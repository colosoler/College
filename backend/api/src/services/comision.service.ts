import prisma from '../config/prisma';
import { Comision } from '@prisma/client';

export interface CreateComisionRequest {
  nombre: string;
  anio: number;
  turno?: string;
  descripcion?: string;
}

export interface UpdateComisionRequest {
  nombre?: string;
  anio?: number;
  turno?: string;
  descripcion?: string;
  activa?: boolean;
}

const comisionInclude = {
  materias: {
    include: {
      materia: { select: { id: true, nombre: true } },
      profesor: { select: { id: true, name: true, surname: true, email: true } },
      _count: { select: { materiales: true, actividades: true } },
    },
  },
  _count: {
    select: { alumnos: true },
  },
};

// ========== COMISIONES (ADMIN) ==========

export async function getAllComisiones(page: number = 1, limit: number = 100) {
  const skip = (page - 1) * limit;
  const [comisiones, total] = await Promise.all([
    prisma.comision.findMany({
      skip,
      take: limit,
      include: comisionInclude,
      orderBy: [{ anio: 'asc' }, { nombre: 'asc' }],
    }),
    prisma.comision.count(),
  ]);
  return {
    data: comisiones,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
}

export async function getComisionById(id: number) {
  const comision = await prisma.comision.findUnique({
    where: { id },
    include: {
      ...comisionInclude,
      alumnos: {
        where: { activo: true },
        include: {
          alumno: { select: { id: true, name: true, surname: true, email: true, username: true } },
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

export async function createComision(data: CreateComisionRequest): Promise<Comision> {
  return prisma.comision.create({
    data: {
      nombre: data.nombre,
      anio: data.anio,
      turno: data.turno,
      descripcion: data.descripcion,
    },
  });
}

export async function updateComision(id: number, data: UpdateComisionRequest): Promise<Comision> {
  const comision = await prisma.comision.findUnique({ where: { id } });
  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  return prisma.comision.update({ where: { id }, data });
}

export async function deleteComision(id: number): Promise<void> {
  const comision = await prisma.comision.findUnique({ where: { id } });
  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  await prisma.comision.delete({ where: { id } });
}

// ========== COMISION-MATERIA (ADMIN) ==========

export async function addMateriaToComision(comisionId: number, materiaId: number, profesorId: number) {
  // Verificar comision
  const comision = await prisma.comision.findUnique({ where: { id: comisionId } });
  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  // Verificar materia
  const materia = await prisma.materia.findUnique({ where: { id: materiaId } });
  if (!materia) {
    const error = new Error('Materia no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  // Verificar profesor
  const profesor = await prisma.user.findUnique({ where: { id: profesorId } });
  if (!profesor || profesor.role !== 'PROFESOR') {
    const error = new Error('El usuario no es un profesor válido');
    (error as any).statusCode = 400;
    throw error;
  }
  // Verificar unique
  const existing = await prisma.comisionMateria.findUnique({
    where: { comisionId_materiaId: { comisionId, materiaId } },
  });
  if (existing) {
    const error = new Error('Esa materia ya está asignada a esta comisión');
    (error as any).statusCode = 400;
    throw error;
  }
  return prisma.comisionMateria.create({
    data: { comisionId, materiaId, profesorId },
    include: {
      materia: { select: { id: true, nombre: true } },
      profesor: { select: { id: true, name: true, surname: true, email: true } },
    },
  });
}

export async function updateComisionMateria(comisionMateriaId: number, profesorId: number) {
  const cm = await prisma.comisionMateria.findUnique({ where: { id: comisionMateriaId } });
  if (!cm) {
    const error = new Error('Asignación no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  const profesor = await prisma.user.findUnique({ where: { id: profesorId } });
  if (!profesor || profesor.role !== 'PROFESOR') {
    const error = new Error('El usuario no es un profesor válido');
    (error as any).statusCode = 400;
    throw error;
  }
  return prisma.comisionMateria.update({
    where: { id: comisionMateriaId },
    data: { profesorId },
    include: {
      materia: { select: { id: true, nombre: true } },
      profesor: { select: { id: true, name: true, surname: true, email: true } },
    },
  });
}

export async function removeMateriaFromComision(comisionMateriaId: number) {
  const cm = await prisma.comisionMateria.findUnique({ where: { id: comisionMateriaId } });
  if (!cm) {
    const error = new Error('Asignación no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  await prisma.comisionMateria.delete({ where: { id: comisionMateriaId } });
}

// ========== ALUMNOS EN COMISIONES (ADMIN) ==========

export async function addAlumnoToComision(comisionId: number, alumnoId: number) {
  const comision = await prisma.comision.findUnique({ where: { id: comisionId } });
  if (!comision) {
    const error = new Error('Comisión no encontrada');
    (error as any).statusCode = 404;
    throw error;
  }
  const alumno = await prisma.user.findUnique({ where: { id: alumnoId } });
  if (!alumno || alumno.role !== 'ALUMNO') {
    const error = new Error('Alumno no encontrado');
    (error as any).statusCode = 404;
    throw error;
  }
  const activeEnrollment = await prisma.alumnoComision.findFirst({
    where: { alumnoId: alumno.id, activo: true },
    include: { comision: { select: { id: true, nombre: true } } },
  });
  if (activeEnrollment) {
    const error = new Error(
      activeEnrollment.comisionId === comisionId
        ? 'El alumno ya esta inscrito en esta comision'
        : `El alumno ya pertenece a la comision ${activeEnrollment.comision.nombre}`
    );
    (error as any).statusCode = 400;
    throw error;
  }

  const existing = await prisma.alumnoComision.findUnique({
    where: { alumnoId_comisionId: { alumnoId: alumno.id, comisionId } },
  });
  if (existing && existing.activo) {
    const error = new Error('El alumno ya está inscrito en esta comisión');
    (error as any).statusCode = 400;
    throw error;
  }
  if (existing) {
    return prisma.alumnoComision.update({
      where: { id: existing.id },
      data: { activo: true },
    });
  }
  return prisma.alumnoComision.create({
    data: { alumnoId: alumno.id, comisionId },
  });
}

export async function removeAlumnoFromComision(comisionId: number, alumnoId: number) {
  const inscripcion = await prisma.alumnoComision.findUnique({
    where: { alumnoId_comisionId: { alumnoId, comisionId } },
  });
  if (!inscripcion) {
    const error = new Error('El alumno no está inscrito en esta comisión');
    (error as any).statusCode = 404;
    throw error;
  }
  await prisma.alumnoComision.delete({ where: { id: inscripcion.id } });
}

// ========== CONSULTAS PARA PROFESOR ==========

export async function getComisionesByProfesor(profesorId: number) {
  const comisionMaterias = await prisma.comisionMateria.findMany({
    where: { profesorId },
    include: {
      comision: { select: { id: true, nombre: true, anio: true, turno: true, activa: true } },
      materia: { select: { id: true, nombre: true } },
      _count: { select: { materiales: true, actividades: true } },
    },
    orderBy: [{ comision: { anio: 'asc' } }, { comision: { nombre: 'asc' } }],
  });
  return comisionMaterias;
}

// ========== CONSULTAS PARA ALUMNO ==========

export async function getComisionesByAlumno(alumnoId: number) {
  const inscripciones = await prisma.alumnoComision.findMany({
    where: { alumnoId, activo: true },
    include: {
      comision: {
        include: {
          materias: {
            include: {
              materia: { select: { id: true, nombre: true } },
              profesor: { select: { id: true, name: true, surname: true } },
              _count: { select: { materiales: true, actividades: true } },
            },
          },
        },
      },
    },
    orderBy: { comision: { anio: 'asc' } },
  });
  return inscripciones.map((i) => i.comision);
}

// ========== ACCESO ==========

export async function verificarAccesoAlumno(alumnoId: number, comisionId: number): Promise<boolean> {
  const inscripcion = await prisma.alumnoComision.findUnique({
    where: { alumnoId_comisionId: { alumnoId, comisionId } },
  });
  return inscripcion !== null && inscripcion.activo;
}
