import { CreateMaterialRequest, MaterialWithUser, UpdateMaterialRequest } from '../types/material.types';
import prisma from '../config/prisma';
import { Material, TipoMaterial } from '@prisma/client';
import { Prisma } from '@prisma/client';

const materialInclude = {
  user: {
    select: {
      id: true,
      username: true,
      name: true,
      surname: true,
    },
  },
  carrera: {
    select: {
      id: true,
      nombre: true,
    },
  },
  materia: {
    select: {
      id: true,
      nombre: true,
    },
  },
  comision: {
    select: {
      id: true,
      nombre: true,
      codigo: true,
    },
  },
};

const mapMaterialToMaterialWithUser = (material: any): MaterialWithUser => {
  const { user, carrera, materia, comision, ...rest } = material;
  return {
    ...rest,
    username: user?.username ?? null,
    profesorNombre: user ? `${user.name} ${user.surname}` : null,
    profesorId: user?.id ?? null,
    carreraNombre: carrera?.nombre ?? null,
    carreraId: carrera?.id ?? null,
    materiaNombre: materia?.nombre ?? null,
    materiaId: materia?.id ?? null,
    comisionNombre: comision?.nombre ?? null,
    comisionCodigo: comision?.codigo ?? null,
    comisionId: comision?.id ?? null,
  } as MaterialWithUser;
};

// Obtener todos los materiales (solo para ADMIN)
export async function getAllMaterials(
  page: number = 1,
  limit: number = 10
): Promise<{ data: MaterialWithUser[]; total: number; page: number; limit: number; totalPages: number }> {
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

  const totalPages = Math.ceil(total / limit);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages,
  };
}

// Obtener materiales de un profesor específico
export async function getMaterialesByProfesor(
  profesorId: number,
  filters?: { comisionId?: number; materiaId?: number; tipo?: TipoMaterial; query?: string },
  page: number = 1,
  limit: number = 10
) {
  const where: any = { userId: profesorId };

  if (filters?.comisionId) {
    where.comisionId = filters.comisionId;
  }

  if (filters?.materiaId) {
    where.materiaId = filters.materiaId;
  }

  if (filters?.tipo) {
    where.tipo = filters.tipo;
  }

  if (filters?.query) {
    where.OR = [
      { titulo: { contains: filters.query, mode: 'insensitive' } },
      { descripcion: { contains: filters.query, mode: 'insensitive' } },
    ];
  }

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

  const totalPages = Math.ceil(total / limit);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages,
  };
}

// Obtener materiales disponibles para un alumno (de sus comisiones)
export async function getMaterialesForAlumno(
  alumnoId: number,
  filters?: { comisionId?: number; materiaId?: number; profesorId?: number; tipo?: TipoMaterial; query?: string },
  page: number = 1,
  limit: number = 10
) {
  // Obtener las comisiones donde el alumno está inscrito
  const inscripciones = await prisma.alumnoComision.findMany({
    where: { alumnoId, activo: true },
    select: { comisionId: true },
  });

  const comisionIds = inscripciones.map((i) => i.comisionId);

  if (comisionIds.length === 0) {
    return {
      data: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
    };
  }

  const where: any = {
    comisionId: { in: comisionIds },
  };

  if (filters?.comisionId && comisionIds.includes(filters.comisionId)) {
    where.comisionId = filters.comisionId;
  }

  if (filters?.materiaId) {
    where.materiaId = filters.materiaId;
  }

  if (filters?.profesorId) {
    where.userId = filters.profesorId;
  }

  if (filters?.tipo) {
    where.tipo = filters.tipo;
  }

  if (filters?.query) {
    where.OR = [
      { titulo: { contains: filters.query, mode: 'insensitive' } },
      { descripcion: { contains: filters.query, mode: 'insensitive' } },
    ];
  }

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

  const totalPages = Math.ceil(total / limit);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages,
  };
}

// Obtener materiales de una comisión específica
export async function getMaterialesByComision(comisionId: number, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;

  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      where: { comisionId },
      orderBy: { createdAt: 'desc' },
      include: materialInclude,
      skip,
      take: limit,
    }),
    prisma.material.count({ where: { comisionId } }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages,
  };
}

// Buscar materiales con filtros (versión legacy para compatibilidad)
export async function findMaterials(
  filters: any,
  page: number = 1,
  limit: number = 10
): Promise<{ data: MaterialWithUser[]; total: number; page: number; limit: number; totalPages: number }> {
  const query = filters.query as string | undefined;
  const { query: _, page: __, limit: ___, ...directFilters } = filters;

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

  const directFilterArray = Object.keys(processedDirectFilters).map((key) => ({
    [key]: processedDirectFilters[key],
  }));

  const textSearchFilter = query
    ? (() => {
        const q = String(query).toLowerCase();
        const or: any[] = [
          { titulo: { contains: query, mode: Prisma.QueryMode.insensitive } },
          { descripcion: { contains: query, mode: Prisma.QueryMode.insensitive } },
        ];

        const tipoMatches = Object.values(TipoMaterial).filter((v) => String(v).toLowerCase().includes(q));
        if (tipoMatches.length > 0) {
          or.push({ tipo: { in: tipoMatches } });
        }

        return { OR: or } as any;
      })()
    : {};

  const combinedFilters = [...directFilterArray, textSearchFilter].filter((f) => Object.keys(f).length > 0);

  const skip = (page - 1) * limit;

  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      where: {
        AND: combinedFilters,
      },
      include: materialInclude,
      skip,
      take: limit,
    }),
    prisma.material.count({
      where: {
        AND: combinedFilters,
      },
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: materials.map(mapMaterialToMaterialWithUser),
    total,
    page,
    limit,
    totalPages,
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

// Verificar si un alumno tiene acceso a un material
export async function verificarAccesoMaterial(alumnoId: number, materialId: number): Promise<boolean> {
  const material = await prisma.material.findUnique({
    where: { id: materialId },
    select: { comisionId: true },
  });

  if (!material) {
    return false;
  }

  if (!material.comisionId) {
    // Material sin comisión, acceso público
    return true;
  }

  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId: material.comisionId,
      },
    },
  });

  return inscripcion !== null && inscripcion.activo;
}

// Crear material (solo profesores)
export async function createMaterial(data: CreateMaterialRequest, profesorId: number): Promise<Material> {
  // Verificar que el usuario es profesor
  const profesor = await prisma.user.findUnique({
    where: { id: profesorId },
  });

  if (!profesor || profesor.role !== 'PROFESOR') {
    const error = new Error('Solo los profesores pueden subir materiales');
    (error as any).statusCode = 403;
    throw error;
  }

  // Si se especifica una comisión, verificar que pertenece al profesor
  if (data.comisionId) {
    const comision = await prisma.comision.findUnique({
      where: { id: data.comisionId },
    });

    if (!comision || comision.profesorId !== profesorId) {
      const error = new Error('No tienes permiso para subir material a esta comisión');
      (error as any).statusCode = 403;
      throw error;
    }
  }

  const created = await prisma.material.create({
    data: {
      añoCursada: data.añoCursada,
      archivo: data.archivo,
      descripcion: data.descripcion,
      numeroParcial: data.numeroParcial,
      titulo: data.titulo,
      materiaId: data.materiaId,
      carreraId: data.carreraId,
      tipo: data.tipo,
      userId: profesorId,
      comisionId: data.comisionId || null,
    },
  });
  return created;
}

// Actualizar material (solo el profesor dueño)
export async function updateMaterial(
  id: number,
  profesorId: number,
  updateData: UpdateMaterialRequest
): Promise<Material> {
  // Verificar que el material existe y pertenece al profesor
  const material = await prisma.material.findUnique({
    where: { id },
  });

  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  if (material.userId !== profesorId) {
    const error = new Error('No tienes permiso para editar este material');
    (error as any).statusCode = 403;
    throw error;
  }

  // Si se está cambiando la comisión, verificar permisos
  if (updateData.comisionId !== undefined && updateData.comisionId !== material.comisionId) {
    if (updateData.comisionId !== null) {
      const comision = await prisma.comision.findUnique({
        where: { id: updateData.comisionId },
      });

      if (!comision || comision.profesorId !== profesorId) {
        const error = new Error('No tienes permiso para mover material a esa comisión');
        (error as any).statusCode = 403;
        throw error;
      }
    }
  }

  try {
    const updated = await prisma.material.update({
      where: { id },
      data: {
        ...(updateData.añoCursada !== undefined ? { añoCursada: updateData.añoCursada } : {}),
        ...(updateData.archivo !== undefined ? { archivo: updateData.archivo } : {}),
        ...(updateData.descripcion !== undefined ? { descripcion: updateData.descripcion } : {}),
        ...(updateData.numeroParcial !== undefined ? { numeroParcial: updateData.numeroParcial } : {}),
        ...(updateData.titulo !== undefined ? { titulo: updateData.titulo } : {}),
        ...(updateData.materiaId !== undefined ? { materiaId: updateData.materiaId } : {}),
        ...(updateData.carreraId !== undefined ? { carreraId: updateData.carreraId } : {}),
        ...(updateData.tipo !== undefined ? { tipo: updateData.tipo } : {}),
        ...(updateData.comisionId !== undefined ? { comisionId: updateData.comisionId } : {}),
      },
    });
    return updated;
  } catch (e: any) {
    if (e.code === 'P2025') {
      const error = new Error('Material no encontrado');
      (error as any).statusCode = 404;
      throw error;
    }
    throw e;
  }
}

// Eliminar material (solo el profesor dueño)
export async function deleteMaterial(id: number, profesorId: number): Promise<void> {
  // Verificar que el material existe y pertenece al profesor
  const material = await prisma.material.findUnique({
    where: { id },
  });

  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  if (material.userId !== profesorId) {
    const error = new Error('No tienes permiso para eliminar este material');
    (error as any).statusCode = 403;
    throw error;
  }

  try {
    await prisma.material.delete({
      where: { id },
    });
  } catch (e: any) {
    if (e.code === 'P2025') {
      const error = new Error('Material no encontrado');
      (error as any).statusCode = 404;
      throw error;
    }
    throw e;
  }
}

// Obtener estadísticas de materiales de un profesor
export async function getProfesorStats(profesorId: number) {
  const [totalMateriales, materialesPorTipo, materialesPorComision] = await Promise.all([
    prisma.material.count({ where: { userId: profesorId } }),
    prisma.material.groupBy({
      by: ['tipo'],
      where: { userId: profesorId },
      _count: { tipo: true },
    }),
    prisma.material.groupBy({
      by: ['comisionId'],
      where: { userId: profesorId, comisionId: { not: null } },
      _count: { comisionId: true },
    }),
  ]);

  return {
    totalMateriales,
    materialesPorTipo: materialesPorTipo.map((m) => ({
      tipo: m.tipo,
      cantidad: m._count.tipo,
    })),
    materialesPorComision: materialesPorComision.map((m) => ({
      comisionId: m.comisionId,
      cantidad: m._count.comisionId,
    })),
  };
}
