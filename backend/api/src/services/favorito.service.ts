import prisma from '../config/prisma';

const materialInclude = {
  user: {
    select: {
      id: true,
      username: true,
      name: true,
      surname: true,
    },
  },
  carrera: { select: { nombre: true } },
  materia: { select: { id: true, nombre: true } },
  comision: {
    select: {
      id: true,
      nombre: true,
      codigo: true,
      profesor: {
        select: {
          id: true,
          name: true,
          surname: true,
        },
      },
    },
  },
};

const mapMaterial = (material: any) => {
  const { user, carrera, materia, comision, ...rest } = material;
  return {
    ...rest,
    username: user?.username ?? null,
    profesorNombre: user ? `${user.name} ${user.surname}` : null,
    carreraNombre: carrera?.nombre ?? null,
    materiaNombre: materia?.nombre ?? null,
    materiaId: materia?.id ?? null,
    comisionNombre: comision?.nombre ?? null,
    comisionCodigo: comision?.codigo ?? null,
  };
};

export async function getFavorito(userId: number, materialId: number) {
  return prisma.favorito.findUnique({
    where: { userId_materialId: { userId, materialId } },
  });
}

export async function getUserFavorites(
  userId: number,
  query?: string,
  page: number = 1,
  limit: number = 10,
  carpetaId?: number | null
) {
  const where: any = { userId };

  // Filtrar por carpeta si se especifica
  if (carpetaId !== undefined) {
    where.carpetaId = carpetaId;
  }

  if (query) {
    where.material = {
      OR: [
        { titulo: { contains: query, mode: 'insensitive' } },
        { descripcion: { contains: query, mode: 'insensitive' } },
      ],
    };
  }

  const skip = (page - 1) * limit;

  const [favoritos, total] = await Promise.all([
    prisma.favorito.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        material: { include: materialInclude },
        carpeta: {
          select: {
            id: true,
            nombre: true,
            color: true,
          },
        },
      },
      skip,
      take: limit,
    }),
    prisma.favorito.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: favoritos.map((f) => ({
      id: f.id,
      createdAt: f.createdAt,
      carpeta: f.carpeta,
      material: mapMaterial(f.material),
    })),
    total,
    page,
    limit,
    totalPages,
  };
}

// Agregar a favoritos con opción de carpeta
export async function addFavorito(userId: number, materialId: number, carpetaId?: number) {
  // Verificar que el usuario es ALUMNO
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || user.role !== 'ALUMNO') {
    const error = new Error('Solo los alumnos pueden agregar favoritos');
    (error as any).statusCode = 403;
    throw error;
  }

  // Verificar que el material existe
  const material = await prisma.material.findUnique({
    where: { id: materialId },
    include: { comision: true },
  });

  if (!material) {
    const error = new Error('Material no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  // Verificar que el alumno tiene acceso al material (está inscrito en la comisión)
  if (material.comisionId) {
    const inscripcion = await prisma.alumnoComision.findUnique({
      where: {
        alumnoId_comisionId: {
          alumnoId: userId,
          comisionId: material.comisionId,
        },
      },
    });

    if (!inscripcion || !inscripcion.activo) {
      const error = new Error('No tienes acceso a este material');
      (error as any).statusCode = 403;
      throw error;
    }
  }

  // Verificar si la carpeta existe y pertenece al usuario
  if (carpetaId) {
    const carpeta = await prisma.carpetaFavorito.findUnique({
      where: { id: carpetaId },
    });

    if (!carpeta || carpeta.userId !== userId) {
      const error = new Error('Carpeta no válida');
      (error as any).statusCode = 400;
      throw error;
    }
  }

  // Verificar si ya existe el favorito
  const existing = await getFavorito(userId, materialId);

  if (existing) {
    // Si ya existe pero quiere cambiar de carpeta, actualizamos
    if (carpetaId !== undefined && existing.carpetaId !== carpetaId) {
      return prisma.favorito.update({
        where: { id: existing.id },
        data: { carpetaId },
      });
    }
    const error = new Error('El material ya está en favoritos');
    (error as any).statusCode = 400;
    throw error;
  }

  return prisma.favorito.create({
    data: {
      userId,
      materialId,
      carpetaId: carpetaId || null,
    },
  });
}

// Eliminar de favoritos
export async function removeFavorito(userId: number, materialId: number) {
  const existing = await getFavorito(userId, materialId);

  if (!existing) {
    const error = new Error('El material no está en favoritos');
    (error as any).statusCode = 404;
    throw error;
  }

  await prisma.favorito.delete({
    where: { id: existing.id },
  });

  return { isFavorite: false };
}

// Toggle favorito (versión simplificada para compatibilidad)
export async function toggleFavorito(userId: number, materialId: number, carpetaId?: number) {
  const existing = await getFavorito(userId, materialId);

  if (existing) {
    await prisma.favorito.delete({
      where: { id: existing.id },
    });
    return { isFavorite: false };
  }

  await addFavorito(userId, materialId, carpetaId);
  return { isFavorite: true };
}

// Verificar si es favorito
export async function checkIsFavorito(userId: number, materialId: number) {
  const favorito = await getFavorito(userId, materialId);
  return {
    isFavorite: !!favorito,
    carpetaId: favorito?.carpetaId || null,
  };
}

// Obtener resumen de favoritos por carpeta
export async function getFavoritosResumen(userId: number) {
  const [totalFavoritos, carpetas, sinCarpeta] = await Promise.all([
    prisma.favorito.count({ where: { userId } }),
    prisma.carpetaFavorito.findMany({
      where: { userId },
      include: {
        _count: {
          select: { favoritos: true },
        },
      },
      orderBy: { nombre: 'asc' },
    }),
    prisma.favorito.count({ where: { userId, carpetaId: null } }),
  ]);

  return {
    totalFavoritos,
    carpetas: carpetas.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      color: c.color,
      cantidadFavoritos: c._count.favoritos,
    })),
    sinCarpeta,
  };
}
