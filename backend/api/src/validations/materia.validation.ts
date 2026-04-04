import { z } from 'zod';

export const createMateriaSchema = z.object({
  nombre: z.string()
    .min(1, 'El nombre es requerido')
    .max(75, 'El nombre debe tener menos de 75 caracteres'),

  anio: z.number({ error: 'El año es requerido' })
    .int().min(1, 'El año debe ser al menos 1').max(7, 'El año debe ser como máximo 7'),

  descripcion: z.string()
    .max(300, 'La descripción debe tener menos de 300 caracteres')
    .optional()
});

// El Schema para actualizar tiene las mismas validaciones que el schema para crear pero con todos sus campos opcionales
export const updateMateriaSchema = createMateriaSchema.partial();