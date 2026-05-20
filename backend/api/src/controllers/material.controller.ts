import { Request, Response, NextFunction } from 'express';
import * as materialService from '../services/material.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { CreateMaterialRequest } from '../types/material.types';
import { TipoMaterial } from '@prisma/client';

function getSafePdfName(value: string) {
  const name = value
    .replace(/\.pdf$/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return name || 'material';
}

function parsePositiveInt(value: unknown, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parsePagination(req: Request) {
  return {
    page: Math.max(1, parsePositiveInt(req.query.page, 1)),
    limit: Math.max(1, Math.min(100, parsePositiveInt(req.query.limit, 10))),
  };
}

function parseMaterialFilters(query: Request['query']): materialService.MaterialListFilters {
  const filters: materialService.MaterialListFilters = {};
  const textQuery = query.query || query.q;

  if (textQuery) filters.query = String(textQuery);
  if (query.comisionId) filters.comisionId = Number(query.comisionId);
  if (query.materiaId) filters.materiaId = Number(query.materiaId);
  if (query.profesorId) filters.profesorId = Number(query.profesorId);
  if (query.userId) filters.userId = Number(query.userId);
  if (query.tipo && Object.values(TipoMaterial).includes(query.tipo as TipoMaterial)) {
    filters.tipo = query.tipo as TipoMaterial;
  }

  return filters;
}

function sendMaterialList(res: Response, result: materialService.MaterialListResult) {
  return res.json({
    success: true,
    data: result.data,
    pagination: result.pagination,
    // Legacy aliases kept while the frontend finishes migrating.
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
  });
}

async function listMaterialsForAuthenticatedUser(
  req: AuthenticatedRequest,
  filters: materialService.MaterialListFilters,
  page: number,
  limit: number
) {
  if (!req.user) {
    const error = new Error('No autenticado');
    (error as any).statusCode = 401;
    throw error;
  }

  if (req.user.role === 'ADMIN') {
    return materialService.getAllMaterials(page, limit, filters);
  }

  if (req.user.role === 'PROFESOR') {
    return materialService.getMaterialesByProfesor(req.user.id, filters, page, limit);
  }

  return materialService.getMaterialesForAlumno(req.user.id, filters, page, limit);
}

export async function getAllMaterials(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { page, limit } = parsePagination(req);
    const filters = parseMaterialFilters(req.query);
    const result = await listMaterialsForAuthenticatedUser(req, filters, page, limit);
    return sendMaterialList(res, result);
  } catch (error) {
    next(error);
  }
}

export async function findMaterials(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { page, limit } = parsePagination(req);
    const filters = parseMaterialFilters(req.query);
    const result = await listMaterialsForAuthenticatedUser(req, filters, page, limit);
    return sendMaterialList(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getMaterialById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const material = await materialService.getMaterialByIdForUser(id, req.user);

    res.json({
      success: true,
      data: material,
    });
  } catch (error) {
    next(error);
  }
}

// SUBIDA DE ARCHIVO PDF
export async function uploadMaterialFile(req: Request, res: Response, next: NextFunction) {
  try {
    const file = req.file as Express.Multer.File & { path?: string; secure_url?: string; url?: string };
    if (!file) {
      return res.status(400).json({ success: false, message: 'No se envio ningun archivo.' });
    }

    const fileUrl = file.path || file.secure_url || file.url;

    if (!fileUrl) {
      return res.status(400).json({ success: false, message: 'Archivo subido pero no se encontro URL.' });
    }

    res.status(200).json({
      success: true,
      data: {
        url: fileUrl,
        tipoRecurso: 'PDF',
        size: file.size,
        originalName: file.originalname,
      },
      url: fileUrl,
      tipoRecurso: 'PDF',
      message: 'Archivo subido correctamente',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMaterialPdfFile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const material = await materialService.getMaterialFileForUser(id, req.user);
    const filename = `${getSafePdfName(material.titulo)}.pdf`;

    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    return res.redirect(302, material.archivo);
  } catch (error) {
    next(error);
  }
}

export async function getMaterialPdfUrl(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const material = await materialService.getMaterialFileForUser(id, req.user);
    res.json({
      success: true,
      data: {
        url: material.archivo,
        filename: `${getSafePdfName(material.titulo)}.pdf`,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const data = req.body as CreateMaterialRequest;
    const profesorId = (req as any).user.id;

    const newMaterial = await materialService.createMaterial(data, profesorId);

    res.status(201).json({
      success: true,
      data: newMaterial,
      message: 'Material creado correctamente',
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMaterial(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    if (req.user.role === 'ADMIN') {
      await materialService.deleteMaterial(id);
      return res.json({ success: true, message: 'Material eliminado correctamente' });
    }

    await materialService.deleteMaterial(id, req.user.id);
    res.json({ success: true, message: 'Material eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function updateMaterial(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const profesorId = (req as any).user.id;
    const updatedMaterial = await materialService.updateMaterial(id, profesorId, req.body);
    res.json({ success: true, message: 'Material actualizado correctamente', data: updatedMaterial });
  } catch (error) {
    next(error);
  }
}

// Materiales del profesor autenticado
export async function getMaterialsByProfesor(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const { page, limit } = parsePagination(req);
    const filters = parseMaterialFilters(req.query);

    const result = await materialService.getMaterialesByProfesor(profesorId, filters, page, limit);
    return sendMaterialList(res, result);
  } catch (error) {
    next(error);
  }
}

// Estadisticas livianas del profesor autenticado
export async function getProfesorStats(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const result = await materialService.getProfesorStats(profesorId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

// Materiales disponibles para el alumno (de sus comisiones)
export async function getMaterialsForAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = (req as any).user.id;
    const { page, limit } = parsePagination(req);
    const filters = parseMaterialFilters(req.query);

    const result = await materialService.getMaterialesForAlumno(alumnoId, filters, page, limit);
    return sendMaterialList(res, result);
  } catch (error) {
    next(error);
  }
}

// Materiales de una comision especifica
export async function getMaterialsByComision(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const comisionId = parseInt(req.params.comisionId);
    const { page, limit } = parsePagination(req);

    const result = await listMaterialsForAuthenticatedUser(req, { comisionId }, page, limit);
    return sendMaterialList(res, result);
  } catch (error) {
    next(error);
  }
}
