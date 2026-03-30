import prisma from '../config/prisma';
import { CarpetaFavorito } from '@prisma/client';

export interface CreateCarpetaRequest {
  nombre: string;
  color?: string;
  userId: number;
}

export interface UpdateCarpetaRequest {
  nombre?: string;
  color?: string;
}

const carpetaInclude = {
  _count: {
    select: {
      favoritos: true,
    },
  },
};

// Obtener todas las carpetas de un usuario
export async function getCarpetasByUser(userId: number) {
  const carpetas = await prisma.carpetaFavorito.findMany({
    where: { userId },
    include: carpetaInclude,
    orderBy: { nombre: 'asc' },
  });

  return carpetas;
}

// Obtener una carpeta por ID
export async function getCarpetaById(id: number, userId: number) {
  const carpeta = await prisma.carpetaFavorito.findUnique({
    where: { id },
    include: {
      ...carpetaInclude,
      favoritos: {
        include: {
          material: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  surname: true,
                  username: true,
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
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!carpeta) {
    const error = new Error('Carpeta no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (carpeta.userId !== userId) {
    const error = new Error('No tienes acceso a esta carpeta');
    (error as any).statusCode = 403;
    throw error;
  }

  return carpeta;
}

// Crear una nueva carpeta
export async function createCarpeta(data: CreateCarpetaRequest): Promise<CarpetaFavorito> {
  // Verificar que el usuario es ALUMNO
  const user = await prisma.user.findUnique({
    where: { id: data.userId },
  });

  if (!user || user.role !== 'ALUMNO') {
    const error = new Error('Solo los alumnos pueden crear carpetas de favoritos');
    (error as any).statusCode = 400;
    throw error;
  }

  // Verificar que no exista otra carpeta con el mismo nombre
  const existingCarpeta = await prisma.carpetaFavorito.findUnique({
    where: {
      userId_nombre: {
        userId: data.userId,
        nombre: data.nombre,
      },
    },
  });

  if (existingCarpeta) {
    const error = new Error('Ya tienes una carpeta con ese nombre');
    (error as any).statusCode = 400;
    throw error;
  }

  return prisma.carpetaFavorito.create({
    data: {
      nombre: data.nombre,
      color: data.color,
      userId: data.userId,
    },
  });
}

// Actualizar una carpeta
export async function updateCarpeta(
  id: number,
  userId: number,
  data: UpdateCarpetaRequest
): Promise<CarpetaFavorito> {
  const carpeta = await prisma.carpetaFavorito.findUnique({
    where: { id },
  });

  if (!carpeta) {
    const error = new Error('Carpeta no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (carpeta.userId !== userId) {
    const error = new Error('No tienes permiso para modificar esta carpeta');
    (error as any).statusCode = 403;
    throw error;
  }

  // Verificar nombre único si se está actualizando
  if (data.nombre && data.nombre !== carpeta.nombre) {
    const existingCarpeta = await prisma.carpetaFavorito.findUnique({
      where: {
        userId_nombre: {
          userId,
          nombre: data.nombre,
        },
      },
    });

    if (existingCarpeta) {
      const error = new Error('Ya tienes una carpeta con ese nombre');
      (error as any).statusCode = 400;
      throw error;
    }
  }

  return prisma.carpetaFavorito.update({
    where: { id },
    data,
  });
}

// Eliminar una carpeta (los favoritos quedarán sin carpeta)
export async function deleteCarpeta(id: number, userId: number): Promise<void> {
  const carpeta = await prisma.carpetaFavorito.findUnique({
    where: { id },
  });

  if (!carpeta) {
    const error = new Error('Carpeta no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (carpeta.userId !== userId) {
    const error = new Error('No tienes permiso para eliminar esta carpeta');
    (error as any).statusCode = 403;
    throw error;
  }

  // Los favoritos quedarán con carpetaId = null por OnDelete: SetNull
  await prisma.carpetaFavorito.delete({
    where: { id },
  });
}

// Mover favorito a una carpeta
export async function moverFavoritoACarpeta(
  favoritoId: number,
  userId: number,
  carpetaId: number | null
) {
  const favorito = await prisma.favorito.findUnique({
    where: { id: favoritoId },
  });

  if (!favorito) {
    const error = new Error('Favorito no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  if (favorito.userId !== userId) {
    const error = new Error('No tienes permiso para modificar este favorito');
    (error as any).statusCode = 403;
    throw error;
  }

  // Verificar que la carpeta existe y pertenece al usuario (si no es null)
  if (carpetaId !== null) {
    const carpeta = await prisma.carpetaFavorito.findUnique({
      where: { id: carpetaId },
    });

    if (!carpeta) {
      const error = new Error('Carpeta no encontrada');
      (error as any).statusCode = 404;
      throw error;
    }

    if (carpeta.userId !== userId) {
      const error = new Error('No tienes acceso a esta carpeta');
      (error as any).statusCode = 403;
      throw error;
    }
  }

  return prisma.favorito.update({
    where: { id: favoritoId },
    data: { carpetaId },
  });
}

// Obtener favoritos sin carpeta
export async function getFavoritosSinCarpeta(userId: number, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;

  const [favoritos, total] = await Promise.all([
    prisma.favorito.findMany({
      where: {
        userId,
        carpetaId: null,
      },
      include: {
        material: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                surname: true,
                username: true,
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
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.favorito.count({
      where: {
        userId,
        carpetaId: null,
      },
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: favoritos,
    total,
    page,
    limit,
    totalPages,
  };
}

// Colores predefinidos para carpetas
export const COLORES_CARPETA = [
  '#2D5A27', // Verde oscuro
  '#4A7C43', // Verde medio
  '#6B9E64', // Verde claro
  '#8B4513', // Marrón
  '#D2691E', // Chocolate
  '#CD853F', // Peru
  '#556B2F', // Verde oliva
  '#2F4F4F', // Verde azulado oscuro
];
