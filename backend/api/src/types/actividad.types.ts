import { PreguntaTipo } from '@prisma/client';

export type ActividadEstado = 'pendiente' | 'vencida' | 'entregada';

export interface ActividadPreguntaInput {
  enunciado: string;
  tipo: PreguntaTipo;
  respuestaCorrecta: string;
  opciones?: string[];
}

export interface CreateActividadRequest {
  titulo: string;
  descripcion?: string | null;
  fechaLimite: Date;
  comisionMateriaId: number;
  preguntas: ActividadPreguntaInput[];
}

export interface SubmitActividadRequest {
  respuestas: Array<{
    preguntaId: number;
    respuesta: string;
  }>;
}

export interface ActividadFilters {
  comisionId?: number;
  materiaId?: number;
  comisionMateriaId?: number;
  query?: string;
  estado?: ActividadEstado;
}
