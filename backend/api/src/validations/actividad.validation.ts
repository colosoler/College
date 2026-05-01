import { z } from 'zod';

const normalizeAnswer = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const preguntaSchema = z.object({
  enunciado: z.string()
    .min(1, 'La pregunta es obligatoria')
    .max(1000, 'La pregunta no puede superar los 1000 caracteres')
    .trim(),
  tipo: z.enum(['ABIERTA', 'MULTIPLE_CHOICE']),
  respuestaCorrecta: z.string()
    .min(1, 'La respuesta correcta es obligatoria')
    .max(500, 'La respuesta correcta no puede superar los 500 caracteres')
    .trim(),
  opciones: z.array(
    z.string()
      .min(1, 'Las opciones no pueden estar vacias')
      .max(300, 'Cada opcion no puede superar los 300 caracteres')
      .trim()
  ).optional(),
}).superRefine((pregunta, ctx) => {
  if (pregunta.tipo !== 'MULTIPLE_CHOICE') return;

  const opciones = pregunta.opciones || [];
  if (opciones.length < 2) {
    ctx.addIssue({
      code: 'custom',
      path: ['opciones'],
      message: 'Las preguntas multiple choice necesitan al menos dos opciones',
    });
    return;
  }

  const normalizedOptions = opciones.map(normalizeAnswer);
  const hasDuplicates = new Set(normalizedOptions).size !== normalizedOptions.length;
  if (hasDuplicates) {
    ctx.addIssue({
      code: 'custom',
      path: ['opciones'],
      message: 'Las opciones no deben repetirse',
    });
  }

  if (!normalizedOptions.includes(normalizeAnswer(pregunta.respuestaCorrecta))) {
    ctx.addIssue({
      code: 'custom',
      path: ['respuestaCorrecta'],
      message: 'La respuesta correcta debe coincidir con una de las opciones',
    });
  }
});

export const createActividadSchema = z.object({
  titulo: z.string()
    .min(1, 'El titulo es obligatorio')
    .max(180, 'El titulo no puede superar los 180 caracteres')
    .trim(),
  descripcion: z.string()
    .max(1000, 'La descripcion no puede superar los 1000 caracteres')
    .trim()
    .optional()
    .nullable(),
  fechaLimite: z.coerce.date()
    .refine((date) => date.getTime() > Date.now(), 'La fecha limite debe ser futura'),
  comisionMateriaId: z.number()
    .int('La materia/comision debe ser valida')
    .positive('La materia/comision debe ser valida'),
  preguntas: z.array(preguntaSchema)
    .min(1, 'La actividad debe tener al menos una pregunta')
    .max(50, 'La actividad no puede superar las 50 preguntas'),
});

export const submitActividadSchema = z.object({
  respuestas: z.array(z.object({
    preguntaId: z.number()
      .int('La pregunta debe ser valida')
      .positive('La pregunta debe ser valida'),
    respuesta: z.string()
      .min(1, 'La respuesta no puede estar vacia')
      .max(1000, 'La respuesta no puede superar los 1000 caracteres')
      .trim(),
  })).min(1, 'Debe responder al menos una pregunta'),
});
