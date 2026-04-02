import { z } from 'zod';
import { TipoMaterial } from '@prisma/client';

export const createMaterialSchema = z.object({
	titulo: z.string()
		.min(1, 'El título es un campo requerido')
		.max(200, 'El título no puede exceder los 200 caracteres')
		.trim(),
	archivo: z.string()
		.min(1, 'El archivo es un campo requerido'),
	tipo: z.nativeEnum(TipoMaterial),
	comisionMateriaId: z.number()
		.int('El ID debe ser un número entero')
		.positive('El ID debe ser un número positivo'),
	descripcion: z.string()
		.max(200, 'La descripción no puede exceder los 200 caracteres')
		.optional(),
	numeroParcial: z.number()
		.int('El número de parcial debe ser un número entero')
		.positive('El número de parcial debe ser un número positivo')
		.optional(),
	añoCursada: z.number()
		.int('El año de cursada debe ser un número entero')
		.positive('El año de cursada debe ser un número positivo')
		.max(new Date().getFullYear(), "El año de cursada no puede ser posterior al año actual")
		.optional(),
});

export const updateMaterialSchema = createMaterialSchema.partial();