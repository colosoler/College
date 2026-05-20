import { createMaterial, deleteMaterial, findMaterials } from '../services/material.service';
import prisma from '../config/prisma';
import { CreateMaterialRequest } from '../types/material.types';
import { TipoMaterial, TipoRecursoMaterial, Material } from '@prisma/client';

jest.mock('../config/prisma', () => ({
	user: {
		findUnique: jest.fn(),
	},
	material: {
		create: jest.fn(),
		delete: jest.fn(),
		findMany: jest.fn(),
		count: jest.fn(),
		findUnique: jest.fn(),
	},
	comisionMateria: {
		findUnique: jest.fn(),
	},
}));

const mockMaterialData: CreateMaterialRequest = {
	añoCursada: 2024,
	archivo: 'path/to/file.pdf',
	tipoRecurso: TipoRecursoMaterial.PDF,
	descripcion: 'Apuntes de Parcial 1',
	numeroParcial: 1,
	titulo: 'Parcial 1 DS25',
	tipo: TipoMaterial.APUNTE,
	comisionMateriaId: 1,
};

const mockCreatedMaterial: Material = {
	id: 1,
	titulo: mockMaterialData.titulo,
	descripcion: mockMaterialData.descripcion || null,
	archivo: mockMaterialData.archivo,
	tipoRecurso: mockMaterialData.tipoRecurso || TipoRecursoMaterial.PDF,
	tipo: mockMaterialData.tipo,
	comisionMateriaId: mockMaterialData.comisionMateriaId,
	numeroParcial: mockMaterialData.numeroParcial || null,
	añoCursada: mockMaterialData.añoCursada || null,
	fecha: new Date(),
	createdAt: new Date(),
	updatedAt: new Date(),
};

const profesorId = 100;

describe('MaterialService - createMaterial', () => {

	beforeEach(() => {
		jest.clearAllMocks();
	});

	test('debe crear un material cuando el profesor está asignado a la comisionMateria', async () => {
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: profesorId, role: 'PROFESOR' });
		(prisma.comisionMateria.findUnique as jest.Mock).mockResolvedValue({ id: 1, profesorId });
		(prisma.material.create as jest.Mock).mockResolvedValue(mockCreatedMaterial);

		const result = await createMaterial(mockMaterialData, profesorId);

		expect(result).toEqual(mockCreatedMaterial);
		expect(prisma.user.findUnique).toHaveBeenCalledWith({
			where: { id: profesorId },
			select: { id: true, role: true },
		});
		expect(prisma.comisionMateria.findUnique).toHaveBeenCalledWith({
			where: { id: mockMaterialData.comisionMateriaId },
			select: { id: true, profesorId: true },
		});
	});

	test('debe lanzar error 403 cuando el usuario no es profesor', async () => {
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: profesorId, role: 'ALUMNO' });

		await expect(createMaterial(mockMaterialData, profesorId))
			.rejects.toThrow('Solo los profesores pueden subir materiales');
	});

	test('debe lanzar error 403 cuando el profesor no está asignado a la comisionMateria', async () => {
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: profesorId, role: 'PROFESOR' });
		(prisma.comisionMateria.findUnique as jest.Mock).mockResolvedValue({ id: 1, profesorId: 999 });

		await expect(createMaterial(mockMaterialData, profesorId))
			.rejects.toThrow('No tienes permiso para subir material a esta comisión/materia');
	});
});

describe('MaterialService - deleteMaterial', () => {

	beforeEach(() => {
		jest.clearAllMocks();
	});

	test('debe eliminar un material cuando existe', async () => {
		const materialId = 1;
		(prisma.material.findUnique as jest.Mock).mockResolvedValue({
			...mockCreatedMaterial,
			comisionMateria: { profesorId },
		});
		(prisma.material.delete as jest.Mock).mockResolvedValue(mockCreatedMaterial);

		await deleteMaterial(materialId, profesorId);

		expect(prisma.material.delete).toHaveBeenCalledWith({
			where: { id: materialId }
		});
	});

	test('debe lanzar error 404 cuando el material no existe', async () => {
		(prisma.material.findUnique as jest.Mock).mockResolvedValue(null);

		await expect(deleteMaterial(999, profesorId))
			.rejects.toThrow('Material no encontrado');
	});

	test('debe lanzar error 403 cuando el profesor no es dueño del material', async () => {
		(prisma.material.findUnique as jest.Mock).mockResolvedValue({
			...mockCreatedMaterial,
			comisionMateria: { profesorId: 999 },
		});

		await expect(deleteMaterial(1, profesorId))
			.rejects.toThrow('No tienes permiso para eliminar este material');
	});
});

describe('MaterialService - findMaterials', () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	test('debe devolver materiales paginados', async () => {
		(prisma.material.findMany as jest.Mock).mockResolvedValue([mockCreatedMaterial]);
		(prisma.material.count as jest.Mock).mockResolvedValue(1);

		const result = await findMaterials({ tipo: TipoMaterial.APUNTE });

		expect(result.data).toHaveLength(1);
		expect(result.total).toBe(1);
		expect(prisma.material.findMany).toHaveBeenCalled();
	});

	test('debe devolver un array vacío cuando no hay materiales', async () => {
		(prisma.material.findMany as jest.Mock).mockResolvedValue([]);
		(prisma.material.count as jest.Mock).mockResolvedValue(0);

		const result = await findMaterials({ query: 'algo_que_no_coincide' });
		expect(result.data).toEqual([]);
		expect(result.total).toBe(0);
	});
});
