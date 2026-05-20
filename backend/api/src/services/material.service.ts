import { CreateMaterialRequest, MaterialWithUser, UpdateMaterialRequest } from '../types/material.types';
import prisma from '../config/prisma';
import { Material, Prisma, Role, TipoMaterial, TipoRecursoMaterial } from '@prisma/client';
import { AuthenticatedUser } from '../types/auth.types';

const materialSelect = {
  id: true,
  titulo: true,
  descripcion: true,
  archivo: true,
  tipoRecurso: true,
  tipo: true,
  fecha: true,
  createdAt: true,
  updatedAt: true,
  comisionMateriaId: true,
  numeroParcial: true,
  añoCursada: true,
  comisionMateria: {
    select: {
      profesorId: true,
      comisionId: true,
      materiaId: true,
      profesor: {
        select: { id: true, name: true, surname: true },
      },
      materia: {
        select: { id: true, nombre: true },
      },
      comision: {
        select: { id: true, nombre: true, anio: true },
      },
    },
  },
} satisfies Prisma.MaterialSelect;

type MaterialPayload = Prisma.MaterialGetPayload<{ select: typeof materialSelect }>;

export interface MaterialListFilters {
  comisionId?: number;
  materiaId?: number;
  profesorId?: number;
  userId?: number;
  tipo?: TipoMaterial;
  query?: string;
}

export interface MaterialListResult {
  data: MaterialWithUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  // Legacy aliases kept for existing frontend code.
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const mapMaterialToMaterialWithUser = (material: MaterialPayload): MaterialWithUser => {
  const { comisionMateria, ...rest } = material;
  return {
    ...rest,
    profesorNombre: comisionMateria?.profesor
      ? `${comisionMateria.profesor.name} ${comisionMateria.profesor.surname}`
      : null,
    profesorId: comisionMateria?.profesor?.id ?? null,
    materiaNombre: comisionMateria?.materia?.nombre ?? null,
    materiaId: comisionMateria?.materia?.id ?? null,
    comisionNombre: comisionMateria?.comision?.nombre ?? null,
    comisionId: comisionMateria?.comision?.id ?? null,
  } as MaterialWithUser;
};

function buildPagination(total: number, page: number, limit: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function buildListResult(
  data: MaterialWithUser[],
  total: number,
  page: number,
  limit: number
): MaterialListResult {
  const pagination = buildPagination(total, page, limit);
  return {
    data,
    pagination,
    total: pagination.total,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: pagination.totalPages,
  };
}

const buildMaterialQueryFilter = (query?: string): Prisma.MaterialWhereInput[] | undefined => {
  const search = query?.trim();
  if (!search) return undefined;

  const or: Prisma.MaterialWhereInput[] = [
    { titulo: { contains: search, mode: Prisma.QueryMode.insensitive } },
    { descripcion: { contains: search, mode: Prisma.QueryMode.insensitive } },
    {
      comisionMateria: {
        materia: { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      },
    },
    {
      comisionMateria: {
        comision: { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      },
    },
  ];

  const normalized = search.toLowerCase();
  const tipoMatches = Object.values(TipoMaterial).filter((tipo) => tipo.toLowerCase().includes(normalized));
  if (tipoMatches.length > 0) {
    or.push({ tipo: { in: tipoMatches } });
  }

  return or;
};

function buildMaterialWhere(
  filters: MaterialListFilters = {},
  baseRelation: Prisma.ComisionMateriaWhereInput = {}
): Prisma.MaterialWhereInput {
  const and: Prisma.MaterialWhereInput[] = [];
  const relation: Prisma.ComisionMateriaWhereInput = { ...baseRelation };

  const profesorId = filters.profesorId ?? filters.userId;
  if (profesorId) relation.profesorId = Number(profesorId);
  if (filters.comisionId) relation.comisionId = Number(filters.comisionId);
  if (filters.materiaId) relation.materiaId = Number(filters.materiaId);

  if (Object.keys(relation).length > 0) {
    and.push({ comisionMateria: relation });
  }

  if (filters.tipo) {
    and.push({ tipo: filters.tipo });
  }

  const queryFilter = buildMaterialQueryFilter(filters.query);
  if (queryFilter) {
    and.push({ OR: queryFilter });
  }

  return and.length > 0 ? { AND: and } : {};
}

async function runMaterialListQuery(
  where: Prisma.MaterialWhereInput,
  page: number,
  limit: number
): Promise<MaterialListResult> {
  const skip = (page - 1) * limit;
  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: materialSelect,
      skip,
      take: limit,
    }),
    prisma.material.count({ where }),
  ]);

  return buildListResult(materials.map(mapMaterialToMaterialWithUser), total, page, limit);
}

// Obtener todos los materiales (ADMIN)
export async function getAllMaterials(
  page: number = 1,
  limit: number = 10,
  filters: MaterialListFilters = {}
): Promise<MaterialListResult> {
  return runMaterialListQuery(buildMaterialWhere(filters), page, limit);
}

// Obtener materiales de un profesor (por sus ComisionMaterias)
export async function getMaterialesByProfesor(
  profesorId: number,
  filters: MaterialListFilters = {},
  page: number = 1,
  limit: number = 10
): Promise<MaterialListResult> {
  return runMaterialListQuery(buildMaterialWhere(filters, { profesorId }), page, limit);
}

// Obtener materiales disponibles para un alumno (de sus comisiones)
export async function getMaterialesForAlumno(
  alumnoId: number,
  filters: MaterialListFilters = {},
  page: number = 1,
  limit: number = 10
): Promise<MaterialListResult> {
  const inscripciones = await prisma.alumnoComision.findMany({
    where: { alumnoId, activo: true },
    select: { comisionId: true },
  });
  const comisionIds = inscripciones.map((i) => i.comisionId);

  if (comisionIds.length === 0) {
    return buildListResult([], 0, page, limit);
  }

  return runMaterialListQuery(
    buildMaterialWhere(filters, { comisionId: { in: comisionIds } }),
    page,
    limit
  );
}

// Obtener materiales de una comision
export async function getMaterialesByComision(
  comisionId: number,
  page: number = 1,
  limit: number = 10
): Promise<MaterialListResult> {
  return runMaterialListQuery(buildMaterialWhere({}, { comisionId }), page, limit);
}

// Buscar materiales con filtros controlados
export async function findMaterials(
  filters: MaterialListFilters,
  page: number = 1,
  limit: number = 10
): Promise<MaterialListResult> {
  return runMaterialListQuery(buildMaterialWhere(filters), page, limit);
}

async function assertMaterialAccess(material: MaterialPayload, user: AuthenticatedUser): Promise<void> {
  if (user.role === Role.ADMIN) return;

  if (user.role === Role.PROFESOR && material.comisionMateria.profesorId === user.id) return;

  if (user.role === Role.ALUMNO) {
    const enrollment = await prisma.alumnoComision.findUnique({
      where: {
        alumnoId_comisionId: {
          alumnoId: user.id,
          comisionId: material.comisionMateria.comisionId,
        },
      },
      select: { activo: true },
    });

    if (enrollment?.activo) return;
  }

  const error = new Error('No tienes permiso para acceder a este material');
  (error as any).statusCode = 403;
  throw error;
}

export async function getMaterialById(id: number): Promise<MaterialWithUser> {
  const material = await prisma.material.findUnique({
    where: { id },
    select: materialSelect,
  });
  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }
  return mapMaterialToMaterialWithUser(material);
}

export async function getMaterialByIdForUser(id: number, user: AuthenticatedUser): Promise<MaterialWithUser> {
  const material = await prisma.material.findUnique({
    where: { id },
    select: materialSelect,
  });
  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  await assertMaterialAccess(material, user);
  return mapMaterialToMaterialWithUser(material);
}

export async function getMaterialFileForUser(id: number, user: AuthenticatedUser): Promise<MaterialWithUser> {
  const material = await getMaterialByIdForUser(id, user);

  if (material.tipoRecurso === TipoRecursoMaterial.LINK) {
    const error = new Error('Este material es un enlace externo');
    (error as any).statusCode = 400;
    throw error;
  }

  return material;
}

// Crear material (solo profesores, deben estar asignados a la ComisionMateria)
export async function createMaterial(data: CreateMaterialRequest, profesorId: number): Promise<Material> {
  const profesor = await prisma.user.findUnique({
    where: { id: profesorId },
    select: { id: true, role: true },
  });
  if (!profesor || profesor.role !== Role.PROFESOR) {
    const error = new Error('Solo los profesores pueden subir materiales');
    (error as any).statusCode = 403;
    throw error;
  }

  const cm = await prisma.comisionMateria.findUnique({
    where: { id: data.comisionMateriaId },
    select: { id: true, profesorId: true },
  });
  if (!cm) {
    const error = new Error('Asignacion comision-materia no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  if (cm.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para subir material a esta comisión/materia');
    (error as any).statusCode = 403;
    throw error;
  }

  return prisma.material.create({
    data: {
      titulo: data.titulo,
      archivo: data.archivo,
      tipoRecurso: data.tipoRecurso ?? TipoRecursoMaterial.PDF,
      tipo: data.tipo,
      comisionMateriaId: data.comisionMateriaId,
      descripcion: data.descripcion,
      numeroParcial: data.numeroParcial,
      añoCursada: data.añoCursada,
    },
  });
}

// Actualizar material (solo el profesor de esa ComisionMateria)
export async function updateMaterial(
  id: number,
  profesorId: number,
  updateData: UpdateMaterialRequest
): Promise<Material> {
  const material = await prisma.material.findUnique({
    where: { id },
    include: { comisionMateria: true },
  });

  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  if (material.comisionMateria.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para editar este material');
    (error as any).statusCode = 403;
    throw error;
  }

  const nextComisionMateriaId = updateData.comisionMateriaId;
  if (nextComisionMateriaId !== undefined) {
    const cm = await prisma.comisionMateria.findUnique({
      where: { id: nextComisionMateriaId },
      select: { id: true, profesorId: true },
    });
    if (!cm) {
      const error = new Error('Asignacion comision-materia no encontrada');
      (error as any).statusCode = 404;
      throw error;
    }
    if (cm.profesorId !== profesorId) {
      const error = new Error('No tienes permiso para mover este material a esa comision/materia');
      (error as any).statusCode = 403;
      throw error;
    }
  }

  return prisma.material.update({
    where: { id },
    data: {
      ...(updateData.titulo !== undefined ? { titulo: updateData.titulo } : {}),
      ...(updateData.archivo !== undefined ? { archivo: updateData.archivo } : {}),
      ...(updateData.tipoRecurso !== undefined ? { tipoRecurso: updateData.tipoRecurso } : {}),
      ...(updateData.tipo !== undefined ? { tipo: updateData.tipo } : {}),
      ...(nextComisionMateriaId !== undefined ? { comisionMateriaId: nextComisionMateriaId } : {}),
      ...(updateData.descripcion !== undefined ? { descripcion: updateData.descripcion } : {}),
      ...(updateData.numeroParcial !== undefined ? { numeroParcial: updateData.numeroParcial } : {}),
      ...(updateData.añoCursada !== undefined ? { añoCursada: updateData.añoCursada } : {}),
    },
  });
}

// Eliminar material (profesor dueño o admin)
export async function deleteMaterial(id: number, profesorId?: number): Promise<void> {
  const material = await prisma.material.findUnique({
    where: { id },
    include: { comisionMateria: true },
  });

  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  if (profesorId !== undefined && material.comisionMateria.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para eliminar este material');
    (error as any).statusCode = 403;
    throw error;
  }

  await prisma.material.delete({ where: { id } });
}

// Estadisticas de un profesor
export async function getProfesorStats(profesorId: number) {
  const [totalMateriales, materialesPorTipo] = await Promise.all([
    prisma.material.count({ where: { comisionMateria: { profesorId } } }),
    prisma.material.groupBy({
      by: ['tipo'],
      where: { comisionMateria: { profesorId } },
      _count: { tipo: true },
    }),
  ]);

  return {
    totalMateriales,
    materialesPorTipo: materialesPorTipo.map((m) => ({
      tipo: m.tipo,
      cantidad: m._count.tipo,
    })),
  };
}
