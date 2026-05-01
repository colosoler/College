import prisma from '../config/prisma';
import { CreateActividadRequest, SubmitActividadRequest, ActividadFilters } from '../types/actividad.types';
import { PreguntaTipo, Prisma } from '@prisma/client';

const comisionMateriaInclude = {
  profesor: { select: { id: true, name: true, surname: true } },
  materia: { select: { id: true, nombre: true } },
  comision: { select: { id: true, nombre: true, anio: true, turno: true } },
};

const preguntaOrder = { orden: 'asc' as const };

function httpError(message: string, statusCode: number) {
  const error = new Error(message);
  (error as any).statusCode = statusCode;
  return error;
}

export function normalizarRespuesta(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function calcularNotaActividad(correctas: number, total: number) {
  if (total <= 0) {
    throw httpError('La actividad no tiene preguntas para corregir', 400);
  }

  if (correctas <= 0) return 1;
  return Math.min(100, Math.max(1, Math.round((correctas / total) * 100)));
}

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function getEstadoActividad(actividad: any, entrega?: any) {
  if (entrega) return 'entregada';
  return new Date() > new Date(actividad.fechaLimite) ? 'vencida' : 'pendiente';
}

function mapPregunta(pregunta: any, includeCorrectAnswer: boolean) {
  const mapped: any = {
    id: pregunta.id,
    enunciado: pregunta.enunciado,
    tipo: pregunta.tipo,
    opciones: asStringArray(pregunta.opciones),
    orden: pregunta.orden,
  };

  if (includeCorrectAnswer) {
    mapped.respuestaCorrecta = pregunta.respuestaCorrecta;
  }

  return mapped;
}

function mapEntrega(entrega: any, includeAlumno: boolean) {
  if (!entrega) return null;

  return {
    id: entrega.id,
    nota: entrega.nota,
    submittedAt: entrega.submittedAt,
    alumno: includeAlumno && entrega.alumno
      ? {
          id: entrega.alumno.id,
          name: entrega.alumno.name,
          surname: entrega.alumno.surname,
          email: entrega.alumno.email,
        }
      : undefined,
    respuestas: (entrega.respuestas || []).map((respuesta: any) => ({
      preguntaId: respuesta.preguntaId,
      respuesta: respuesta.respuesta,
      correcta: respuesta.correcta,
    })),
  };
}

function mapActividad(actividad: any, options: {
  includePreguntas?: boolean;
  includeCorrectAnswers?: boolean;
  includeEntregas?: boolean;
  alumnoContext?: boolean;
} = {}) {
  const entregaAlumno = actividad.entregas?.[0];
  const totalPreguntas = actividad._count?.preguntas ?? actividad.preguntas?.length ?? 0;
  const totalEntregas = actividad._count?.entregas ?? actividad.entregas?.length ?? 0;
  const comisionMateria = actividad.comisionMateria;

  const mapped: any = {
    id: actividad.id,
    titulo: actividad.titulo,
    descripcion: actividad.descripcion,
    fechaLimite: actividad.fechaLimite,
    createdAt: actividad.createdAt,
    updatedAt: actividad.updatedAt,
    comisionMateriaId: actividad.comisionMateriaId,
    comisionId: comisionMateria?.comision?.id ?? null,
    comisionNombre: comisionMateria?.comision?.nombre ?? null,
    comisionAnio: comisionMateria?.comision?.anio ?? null,
    comisionTurno: comisionMateria?.comision?.turno ?? null,
    materiaId: comisionMateria?.materia?.id ?? null,
    materiaNombre: comisionMateria?.materia?.nombre ?? null,
    profesorId: comisionMateria?.profesor?.id ?? null,
    profesorNombre: comisionMateria?.profesor
      ? `${comisionMateria.profesor.name} ${comisionMateria.profesor.surname}`
      : null,
    totalPreguntas,
    totalEntregas,
    vencida: new Date() > new Date(actividad.fechaLimite),
  };

  if (options.alumnoContext) {
    mapped.estado = getEstadoActividad(actividad, entregaAlumno);
    mapped.entrega = mapEntrega(entregaAlumno, false);
  }

  if (options.includePreguntas) {
    mapped.preguntas = (actividad.preguntas || []).map((pregunta: any) =>
      mapPregunta(pregunta, Boolean(options.includeCorrectAnswers))
    );
  }

  if (options.includeEntregas) {
    mapped.entregas = (actividad.entregas || []).map((entrega: any) => mapEntrega(entrega, true));
  }

  return mapped;
}

function buildQueryFilter(query?: string) {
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
}

function buildRelationFilters(filters?: ActividadFilters) {
  const relation: any = {};
  const where: any = {};

  if (filters?.comisionMateriaId) {
    where.comisionMateriaId = filters.comisionMateriaId;
  }
  if (filters?.comisionId) {
    relation.comisionId = filters.comisionId;
  }
  if (filters?.materiaId) {
    relation.materiaId = filters.materiaId;
  }

  return { relation, where };
}

export async function createActividad(data: CreateActividadRequest, profesorId: number) {
  const profesor = await prisma.user.findUnique({ where: { id: profesorId } });
  if (!profesor || profesor.role !== 'PROFESOR') {
    throw httpError('Solo los profesores pueden crear actividades', 403);
  }

  const comisionMateria = await prisma.comisionMateria.findUnique({
    where: { id: data.comisionMateriaId },
    include: comisionMateriaInclude,
  });

  if (!comisionMateria) {
    throw httpError('Asignacion comision-materia no encontrada', 404);
  }

  if (comisionMateria.profesorId !== profesorId) {
    throw httpError('No tienes permiso para crear actividades en esta comision/materia', 403);
  }

  const actividad = await prisma.actividad.create({
    data: {
      titulo: data.titulo,
      descripcion: data.descripcion || null,
      fechaLimite: new Date(data.fechaLimite),
      comisionMateriaId: data.comisionMateriaId,
      preguntas: {
        create: data.preguntas.map((pregunta, index) => ({
          enunciado: pregunta.enunciado,
          tipo: pregunta.tipo,
          respuestaCorrecta: pregunta.respuestaCorrecta,
          opciones: pregunta.tipo === PreguntaTipo.MULTIPLE_CHOICE
            ? pregunta.opciones || []
            : Prisma.JsonNull,
          orden: index + 1,
        })),
      },
    },
    include: {
      comisionMateria: { include: comisionMateriaInclude },
      preguntas: { orderBy: preguntaOrder },
      _count: { select: { preguntas: true, entregas: true } },
    },
  });

  return mapActividad(actividad, { includePreguntas: true, includeCorrectAnswers: true });
}

export async function getActividadesByProfesor(
  profesorId: number,
  filters?: ActividadFilters,
  page: number = 1,
  limit: number = 10
) {
  const { relation, where } = buildRelationFilters(filters);
  const queryFilter = buildQueryFilter(filters?.query);

  where.comisionMateria = { profesorId, ...relation };
  if (queryFilter) where.OR = queryFilter;

  const skip = (page - 1) * limit;
  const [actividades, total] = await Promise.all([
    prisma.actividad.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        comisionMateria: { include: comisionMateriaInclude },
        _count: { select: { preguntas: true, entregas: true } },
      },
      skip,
      take: limit,
    }),
    prisma.actividad.count({ where }),
  ]);

  return {
    data: actividades.map((actividad) => mapActividad(actividad)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getActividadesForAlumno(
  alumnoId: number,
  filters?: ActividadFilters,
  page: number = 1,
  limit: number = 10
) {
  const inscripciones = await prisma.alumnoComision.findMany({
    where: { alumnoId, activo: true },
    select: { comisionId: true },
  });
  const comisionIds = inscripciones.map((inscripcion) => inscripcion.comisionId);

  if (comisionIds.length === 0) {
    return { data: [], total: 0, page, limit, totalPages: 0 };
  }

  if (filters?.comisionId && !comisionIds.includes(filters.comisionId)) {
    return { data: [], total: 0, page, limit, totalPages: 0 };
  }

  const { relation, where } = buildRelationFilters(filters);
  where.comisionMateria = {
    comisionId: filters?.comisionId || { in: comisionIds },
    ...relation,
  };

  const queryFilter = buildQueryFilter(filters?.query);
  if (queryFilter) where.OR = queryFilter;

  const now = new Date();
  if (filters?.estado === 'entregada') {
    where.entregas = { some: { alumnoId } };
  }
  if (filters?.estado === 'pendiente') {
    where.entregas = { none: { alumnoId } };
    where.fechaLimite = { gte: now };
  }
  if (filters?.estado === 'vencida') {
    where.entregas = { none: { alumnoId } };
    where.fechaLimite = { lt: now };
  }

  const skip = (page - 1) * limit;
  const [actividades, total] = await Promise.all([
    prisma.actividad.findMany({
      where,
      orderBy: [{ fechaLimite: 'asc' }, { createdAt: 'desc' }],
      include: {
        comisionMateria: { include: comisionMateriaInclude },
        entregas: {
          where: { alumnoId },
          include: { respuestas: true },
        },
        _count: { select: { preguntas: true, entregas: true } },
      },
      skip,
      take: limit,
    }),
    prisma.actividad.count({ where }),
  ]);

  return {
    data: actividades.map((actividad) => mapActividad(actividad, { alumnoContext: true })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getActividadForProfesor(id: number, profesorId: number) {
  const actividad = await prisma.actividad.findUnique({
    where: { id },
    include: {
      comisionMateria: { include: comisionMateriaInclude },
      preguntas: { orderBy: preguntaOrder },
      entregas: {
        orderBy: { submittedAt: 'desc' },
        include: {
          alumno: { select: { id: true, name: true, surname: true, email: true } },
          respuestas: true,
        },
      },
      _count: { select: { preguntas: true, entregas: true } },
    },
  });

  if (!actividad) {
    throw httpError('Actividad no encontrada', 404);
  }

  if (actividad.comisionMateria.profesorId !== profesorId) {
    throw httpError('No tienes permiso para ver esta actividad', 403);
  }

  return mapActividad(actividad, {
    includePreguntas: true,
    includeCorrectAnswers: true,
    includeEntregas: true,
  });
}

export async function getActividadForAlumno(id: number, alumnoId: number) {
  const actividad = await prisma.actividad.findUnique({
    where: { id },
    include: {
      comisionMateria: { include: comisionMateriaInclude },
      preguntas: { orderBy: preguntaOrder },
      entregas: {
        where: { alumnoId },
        include: { respuestas: true },
      },
      _count: { select: { preguntas: true, entregas: true } },
    },
  });

  if (!actividad) {
    throw httpError('Actividad no encontrada', 404);
  }

  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId: actividad.comisionMateria.comisionId,
      },
    },
  });

  if (!inscripcion || !inscripcion.activo) {
    throw httpError('No tienes acceso a esta actividad', 403);
  }

  return mapActividad(actividad, {
    includePreguntas: true,
    includeCorrectAnswers: false,
    alumnoContext: true,
  });
}

export async function submitActividad(actividadId: number, alumnoId: number, data: SubmitActividadRequest) {
  const actividad = await prisma.actividad.findUnique({
    where: { id: actividadId },
    include: {
      comisionMateria: true,
      preguntas: { orderBy: preguntaOrder },
      entregas: { where: { alumnoId } },
    },
  });

  if (!actividad) {
    throw httpError('Actividad no encontrada', 404);
  }

  const inscripcion = await prisma.alumnoComision.findUnique({
    where: {
      alumnoId_comisionId: {
        alumnoId,
        comisionId: actividad.comisionMateria.comisionId,
      },
    },
  });

  if (!inscripcion || !inscripcion.activo) {
    throw httpError('No tienes acceso a esta actividad', 403);
  }

  if (new Date() > new Date(actividad.fechaLimite)) {
    throw httpError('La actividad esta vencida y ya no puede completarse', 400);
  }

  if (actividad.entregas.length > 0) {
    throw httpError('Ya entregaste esta actividad', 400);
  }

  const respuestas = new Map<number, string>();
  for (const respuesta of data.respuestas) {
    if (respuestas.has(respuesta.preguntaId)) {
      throw httpError('Hay preguntas respondidas mas de una vez', 400);
    }
    respuestas.set(respuesta.preguntaId, respuesta.respuesta);
  }

  const preguntaIds = new Set(actividad.preguntas.map((pregunta) => pregunta.id));
  for (const preguntaId of respuestas.keys()) {
    if (!preguntaIds.has(preguntaId)) {
      throw httpError('Una de las respuestas no pertenece a esta actividad', 400);
    }
  }

  const faltantes = actividad.preguntas.filter((pregunta) => !respuestas.has(pregunta.id));
  if (faltantes.length > 0) {
    throw httpError('Debes responder todas las preguntas antes de entregar', 400);
  }

  const respuestasCorregidas = actividad.preguntas.map((pregunta) => {
    const respuesta = respuestas.get(pregunta.id) || '';
    const correcta = normalizarRespuesta(respuesta) === normalizarRespuesta(pregunta.respuestaCorrecta);
    return {
      preguntaId: pregunta.id,
      respuesta,
      correcta,
    };
  });

  const correctas = respuestasCorregidas.filter((respuesta) => respuesta.correcta).length;
  const nota = calcularNotaActividad(correctas, actividad.preguntas.length);

  await prisma.actividadEntrega.create({
    data: {
      actividadId,
      alumnoId,
      nota,
      respuestas: {
        create: respuestasCorregidas,
      },
    },
  });

  return getActividadForAlumno(actividadId, alumnoId);
}
