import { CreateMaterialRequest, MaterialWithUser, UpdateMaterialRequest } from '../types/material.types';
import prisma from '../config/prisma';
import { Material, TipoMaterial, TipoRecursoMaterial } from '@prisma/client';
import { Prisma } from '@prisma/client';

const materialInclude = {
  comisionMateria: {
    include: {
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
};

const mapMaterialToMaterialWithUser = (material: any): MaterialWithUser => {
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

const buildMaterialQueryFilter = (query?: string) => {
  const search = query?.trim();
  if (!search) return undefined;

  return [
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
};

// Obtener todos los materiales (ADMIN)
export async function getAllMaterials(page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;
  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      orderBy: { createdAt: 'desc' },
      include: materialInclude,
      skip,
      take: limit,
    }),
    prisma.material.count(),
  ]);
  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// Obtener materiales de un profesor (por sus ComisionMaterias)
export async function getMaterialesByProfesor(
  profesorId: number,
  filters?: { comisionId?: number; materiaId?: number; tipo?: TipoMaterial; query?: string },
  page: number = 1,
  limit: number = 10
) {
  const where: any = {
    comisionMateria: { profesorId },
  };
  if (filters?.comisionId) {
    where.comisionMateria.comisionId = filters.comisionId;
  }
  if (filters?.materiaId) {
    where.comisionMateria.materiaId = filters.materiaId;
  }
  if (filters?.tipo) {
    where.tipo = filters.tipo;
  }
  const queryFilter = buildMaterialQueryFilter(filters?.query);
  if (queryFilter) {
    where.OR = queryFilter;
  }

  const skip = (page - 1) * limit;
  const [materials, total] = await Promise.all([
    prisma.material.findMany({ where, orderBy: { createdAt: 'desc' }, include: materialInclude, skip, take: limit }),
    prisma.material.count({ where }),
  ]);
  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// Obtener materiales disponibles para un alumno (de sus comisiones)
export async function getMaterialesForAlumno(
  alumnoId: number,
  filters?: { materiaId?: number; profesorId?: number; tipo?: TipoMaterial; query?: string },
  page: number = 1,
  limit: number = 10
) {
  const inscripciones = await prisma.alumnoComision.findMany({
    where: { alumnoId, activo: true },
    select: { comisionId: true },
  });
  const comisionIds = inscripciones.map((i) => i.comisionId);

  if (comisionIds.length === 0) {
    return { data: [], total: 0, page, limit, totalPages: 0 };
  }

  const where: any = {
    comisionMateria: { comisionId: { in: comisionIds } },
  };
  if (filters?.materiaId) {
    where.comisionMateria.materiaId = filters.materiaId;
  }
  if (filters?.profesorId) {
    where.comisionMateria.profesorId = filters.profesorId;
  }
  if (filters?.tipo) {
    where.tipo = filters.tipo;
  }
  const queryFilter = buildMaterialQueryFilter(filters?.query);
  if (queryFilter) {
    where.OR = queryFilter;
  }

  const skip = (page - 1) * limit;
  const [materials, total] = await Promise.all([
    prisma.material.findMany({ where, orderBy: { createdAt: 'desc' }, include: materialInclude, skip, take: limit }),
    prisma.material.count({ where }),
  ]);
  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// Obtener materiales de una comisión
export async function getMaterialesByComision(comisionId: number, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;
  const where = { comisionMateria: { comisionId } };
  const [materials, total] = await Promise.all([
    prisma.material.findMany({ where, orderBy: { createdAt: 'desc' }, include: materialInclude, skip, take: limit }),
    prisma.material.count({ where }),
  ]);
  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// Buscar materiales con filtros
export async function findMaterials(
  filters: any,
  page: number = 1,
  limit: number = 10
) {
  const query = (filters.query || filters.q) as string | undefined;
  const { query: _, q: __q, page: __, limit: ___, ...directFilters } = filters;

  const processedDirectFilters: Record<string, number | string> = {};
  for (const key in directFilters) {
    const value = directFilters[key];
    if (value !== '' && value !== null && value !== undefined) {
      if (!isNaN(Number(value))) {
        processedDirectFilters[key] = Number(value);
      } else {
        processedDirectFilters[key] = value;
      }
    }
  }

  const directFilterArray = Object.keys(processedDirectFilters).map((key) => {
    const value = processedDirectFilters[key];

    if (key === 'comisionId') return { comisionMateria: { comisionId: value } };
    if (key === 'materiaId') return { comisionMateria: { materiaId: value } };
    if (key === 'profesorId') return { comisionMateria: { profesorId: value } };

    return { [key]: value };
  });

  const textSearchFilter = query
    ? (() => {
        const q = String(query).toLowerCase();
        const or: any[] = buildMaterialQueryFilter(query) || [];
        const tipoMatches = Object.values(TipoMaterial).filter((v) => String(v).toLowerCase().includes(q));
        if (tipoMatches.length > 0) {
          or.push({ tipo: { in: tipoMatches } });
        }
        return { OR: or } as any;
      })()
    : {};

  const combinedFilters = [...directFilterArray, textSearchFilter].filter((f) => Object.keys(f).length > 0);
  const where = combinedFilters.length > 0 ? { AND: combinedFilters } : {};
  const skip = (page - 1) * limit;

  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: materialInclude,
      skip,
      take: limit,
    }),
    prisma.material.count({ where }),
  ]);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getMaterialById(id: number): Promise<MaterialWithUser> {
  const material = await prisma.material.findUnique({
    where: { id },
    include: materialInclude,
  });
  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }
  return mapMaterialToMaterialWithUser(material);
}

// Crear material (solo profesores, deben estar asignados a la ComisionMateria)
export async function createMaterial(data: CreateMaterialRequest, profesorId: number): Promise<Material> {
  const profesor = await prisma.user.findUnique({ where: { id: profesorId } });
  if (!profesor || profesor.role !== 'PROFESOR') {
    const error = new Error('Solo los profesores pueden subir materiales');
    (error as any).statusCode = 403;
    throw error;
  }

  const cm = await prisma.comisionMateria.findUnique({ where: { id: data.comisionMateriaId } });
  if (!cm) {
    const error = new Error('Asignación comisión-materia no encontrada');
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
    const cm = await prisma.comisionMateria.findUnique({ where: { id: nextComisionMateriaId } });
    if (!cm) {
      const error = new Error('Asignación comisión-materia no encontrada');
      (error as any).statusCode = 404;
      throw error;
    }
    if (cm.profesorId !== profesorId) {
      const error = new Error('No tienes permiso para mover este material a esa comisión/materia');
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

// Estadísticas de un profesor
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
