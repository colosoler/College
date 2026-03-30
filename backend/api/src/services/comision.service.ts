import prisma from '../config/prisma';
import { Comision } from '@prisma/client';

export interface CreateComisionRequest {
  nombre: string;
  codigo: string;
  descripcion?: string;
  anio: number;
  cuatrimestre?: number;
  profesorId: number;
  materiaId: number;
}

export interface UpdateComisionRequest {
  nombre?: string;
  codigo?: string;
  descripcion?: string;
  anio?: number;
  cuatrimestre?: number;
  activa?: boolean;
}

const comisionInclude = {
  profesor: {
    select: {
      id: true,
      name: true,
      surname: true,
      email: true,
      username: true,
    },
  },
  materia: {
    select: {
      id: true,
      nombre: true,
    },
  },
  _count: {
    select: {
      alumnos: true,
      materiales: true,
    },
  },
};

// Obtener todas las comisiones de un profesor
export async function getComisionesByProfesor(profesorId: number, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;

  const [comisiones, total] = await Promise.all([
    prisma.comision.findMany({
      where: { profesorId },
      include: comisionInclude,
      orderBy: [{ anio: 'desc' }, { cuatrimestre: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.comision.count({ where: { profesorId } }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: comisiones,
    total,
    page,
    limit,
    totalPages,
  };
}

// Obtener comisiones en las que un alumno está inscrito
export async function getComisionesByAlumno(alumnoId: number, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;

  const [inscripciones, total] = await Promise.all([
    prisma.alumnoComision.findMany({
      where: { alumnoId, activo: true },
      include: {
        comision: {
          include: comisionInclude,
        },
      },
      orderBy: { fechaInscripcion: 'desc' },
      skip,
      take: limit,
    }),
    prisma.alumnoComision.count({ where: { alumnoId, activo: true } }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data: inscripciones.map((i) => i.comision),
    total,
    page,
    limit,
    totalPages,
  };
}

// Obtener una comisión por ID
export async function getComisionById(id: number) {
  const comision = await prisma.comision.findUnique({
    where: { id },
    include: {
      ...comisionInclude,
      alumnos: {
        include: {
          alumno: {
            select: {
              id: true,
              name: true,
              surname: true,
              email: true,
              username: true,
            },
          },
        },
      },
    },
  });

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  return comision;
}

// Obtener comisión por código
export async function getComisionByCodigo(codigo: string) {
  return prisma.comision.findUnique({
    where: { codigo },
    include: comisionInclude,
  });
}

// Crear una nueva comisión
export async function createComision(data: CreateComisionRequest): Promise<Comision> {
  // Verificar que el profesor existe y tiene rol PROFESOR
  const profesor = await prisma.user.findUnique({
    where: { id: data.profesorId },
  });

  if (!profesor || profesor.role !== 'PROFESOR') {
    const error = new Error('El usuario no es un profesor válido');
    (error as any).statusCode = 400;
    throw error;
  }

  // Verificar que la materia existe
  const materia = await prisma.materia.findUnique({
    where: { id: data.materiaId },
  });

  if (!materia) {
    const error = new Error('La materia no existe');
    (error as any).statusCode = 400;
    throw error;
  }

  // Verificar que el código no existe
  const existingCodigo = await getComisionByCodigo(data.codigo);
  if (existingCodigo) {
    const error = new Error('Ya existe una comisión con ese código');
    (error as any).statusCode = 400;
    throw error;
  }

  return prisma.comision.create({
    data: {
      nombre: data.nombre,
      codigo: data.codigo,
      descripcion: data.descripcion,
      anio: data.anio,
      cuatrimestre: data.cuatrimestre,
      profesorId: data.profesorId,
      materiaId: data.materiaId,
    },
  });
}

// Actualizar una comisión
export async function updateComision(id: number, profesorId: number, data: UpdateComisionRequest): Promise<Comision> {
  // Verificar que la comisión pertenece al profesor
  const comision = await prisma.comision.findUnique({
    where: { id },
  });

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (comision.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para modificar esta comisión');
    (error as any).statusCode = 403;
    throw error;
  }

  // Si se está actualizando el código, verificar que no exista
  if (data.codigo && data.codigo !== comision.codigo) {
    const existingCodigo = await getComisionByCodigo(data.codigo);
    if (existingCodigo) {
      const error = new Error('Ya existe una comisión con ese código');
      (error as any).statusCode = 400;
      throw error;
    }
  }

  return prisma.comision.update({
    where: { id },
    data,
  });
}

// Eliminar una comisión
export async function deleteComision(id: number, profesorId: number): Promise<void> {
  const comision = await prisma.comision.findUnique({
    where: { id },
  });

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (comision.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para eliminar esta comisión');
    (error as any).statusCode = 403;
    throw error;
  }

  await prisma.comision.delete({
    where: { id },
  });
}

// Inscribir alumno a una comisión (por código)
export async function inscribirAlumno(codigo: string, alumnoId: number) {
  // Verificar que el alumno existe y tiene rol ALUMNO
  const alumno = await prisma.user.findUnique({
    where: { id: alumnoId },
  });

  if (!alumno || alumno.role !== 'ALUMNO') {
    const error = new Error('El usuario no es un alumno válido');
    (error as any).statusCode = 400;
    throw error;
  }

  // Buscar la comisión por código
  const comision = await getComisionByCodigo(codigo);

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (!comision.activa) {
    const error = new Error('La comisión no está activa');
    (error as any).statusCode = 400;
    throw error;
  }

  // Verificar si ya está inscrito
  const existingInscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId: comision.id,
      },
    },
  });

  if (existingInscripcion) {
    if (existingInscripcion.activo) {
      const error = new Error('Ya estás inscrito en esta comisión');
      (error as any).statusCode = 400;
      throw error;
    }
    // Reactivar inscripción
    return prisma.alumnoComision.update({
      where: { id: existingInscripcion.id },
      data: { activo: true },
    });
  }

  return prisma.alumnoComision.create({
    data: {
      alumnoId,
      comisionId: comision.id,
    },
  });
}

// Desinscribir alumno de una comisión
export async function desinscribirAlumno(comisionId: number, alumnoId: number) {
  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId,
      },
    },
  });

  if (!inscripcion) {
    const error = new Error('No estás inscrito en esta comisión');
    (error as any).statusCode = 404;
    throw error;
  }

  return prisma.alumnoComision.update({
    where: { id: inscripcion.id },
    data: { activo: false },
  });
}

// Agregar alumno a comisión (desde el lado del profesor)
export async function agregarAlumnoAComision(comisionId: number, profesorId: number, alumnoEmail: string) {
  // Verificar que la comisión pertenece al profesor
  const comision = await prisma.comision.findUnique({
    where: { id: comisionId },
  });

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (comision.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para modificar esta comisión');
    (error as any).statusCode = 403;
    throw error;
  }

  // Buscar al alumno por email
  const alumno = await prisma.user.findUnique({
    where: { email: alumnoEmail },
  });

  if (!alumno || alumno.role !== 'ALUMNO') {
    const error = new Error('Alumno no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }

  // Verificar si ya está inscrito
  const existingInscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId: alumno.id,
        comisionId,
      },
    },
  });

  if (existingInscripcion && existingInscripcion.activo) {
    const error = new Error('El alumno ya está inscrito en esta comisión');
    (error as any).statusCode = 400;
    throw error;
  }

  if (existingInscripcion) {
    return prisma.alumnoComision.update({
      where: { id: existingInscripcion.id },
      data: { activo: true },
    });
  }

  return prisma.alumnoComision.create({
    data: {
      alumnoId: alumno.id,
      comisionId,
    },
  });
}

// Remover alumno de comisión (desde el lado del profesor)
export async function removerAlumnoDeComision(comisionId: number, profesorId: number, alumnoId: number) {
  // Verificar que la comisión pertenece al profesor
  const comision = await prisma.comision.findUnique({
    where: { id: comisionId },
  });

  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }

  if (comision.profesorId !== profesorId) {
    const error = new Error('No tienes permiso para modificar esta comisión');
    (error as any).statusCode = 403;
    throw error;
  }

  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId,
      },
    },
  });

  if (!inscripcion) {
    const error = new Error('El alumno no está inscrito en esta comisión');
    (error as any).statusCode = 404;
    throw error;
  }

  return prisma.alumnoComision.delete({
    where: { id: inscripcion.id },
  });
}

// Verificar si un alumno tiene acceso a una comisión
export async function verificarAccesoAlumno(alumnoId: number, comisionId: number): Promise<boolean> {
  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId,
      },
    },
  });

  return inscripcion !== null && inscripcion.activo;
}
