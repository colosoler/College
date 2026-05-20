import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import cloudinary from '../config/cloudinary';
import * as materialService from '../services/material.service';
import { AuthenticatedRequest } from "../types/auth.types";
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

function uploadPdfBuffer(file: Express.Multer.File): Promise<string> {
  return new Promise((resolve, reject) => {
    const publicId = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${getSafePdfName(file.originalname)}.pdf`;
    const stream = cloudinary.v2.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'user_files',
        public_id: publicId,
        overwrite: false,
        filename_override: file.originalname,
      },
      (error, result) => {
        if (error) return reject(error);

        const url = result?.secure_url || result?.url;
        if (!url) return reject(new Error('Archivo subido pero no se encontrÃ³ URL.'));

        resolve(url);
      }
    );

    stream.end(file.buffer);
  });
}

export async function getAllMaterials(req: Request, res: Response, next: NextFunction) {
    try {
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));
        
        const result = await materialService.getAllMaterials(page, limit);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

export async function findMaterials(req: Request, res: Response, next: NextFunction) {
    try {
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));
        
        const result = await materialService.findMaterials(req.query, page, limit);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

export async function getMaterialById(req: Request, res: Response, next: NextFunction)  {
    try {
        const id = parseInt(req.params.id);
        const material = await materialService.getMaterialById(id);

        if (!material) return res.status(404).json({ success: false, message: 'Material no encontrado' });

        // Devuelve la URL pública directamente
        res.json({
            success: true,
            data: material
        });
    } catch (error) {
        next(error);
    }
}


// controllers/material.controller.ts
// SUBIDA DE ARCHIVO PDF
export async function uploadMaterialFile(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No se envió ningún archivo.' });
    }

    // multer-storage-cloudinary puede devolver distintas propiedades según la versión
    const fileUrl = await uploadPdfBuffer(req.file);

    if (!fileUrl) {
      console.error('uploadMaterialFile: archivo subido pero no se encontró URL en req.file', req.file);
      return res.status(400).json({ success: false, message: 'Archivo subido pero no se encontró URL.' });
    }

    res.status(200).json({
      success: true,
      url: fileUrl,
      tipoRecurso: 'PDF',
      message: 'Archivo subido correctamente',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMaterialPdfFile(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const material = await materialService.getMaterialById(id);

    if (material.tipoRecurso === 'LINK') {
      return res.status(400).json({ success: false, message: 'Este material es un enlace externo' });
    }

    const upstream = await axios.get(material.archivo, {
      responseType: 'stream',
      headers: { Accept: 'application/pdf,application/octet-stream,*/*' },
    });

    const filename = `${getSafePdfName(material.titulo)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');

    upstream.data.on('error', next);
    upstream.data.pipe(res);
  } catch (error) {
    next(error);
  }
}

// =====================
// Crear material
// =====================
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

        const userId = req.user.id;
        const userRole = req.user.role;

        // Admin puede eliminar cualquier material
        if (userRole === 'ADMIN') {
            await materialService.deleteMaterial(id);
            return res.json({ success: true, message: 'Material eliminado correctamente' });
        }

        // Profesor solo puede eliminar sus propios materiales
        await materialService.deleteMaterial(id, userId);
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
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));

    const filters: any = {};
    if (req.query.comisionId) filters.comisionId = Number(req.query.comisionId);
    if (req.query.materiaId) filters.materiaId = Number(req.query.materiaId);
    if (req.query.tipo) filters.tipo = req.query.tipo as TipoMaterial;
    if (req.query.query || req.query.q) filters.query = (req.query.query || req.query.q) as string;

    const result = await materialService.getMaterialesByProfesor(profesorId, filters, page, limit);
    res.json({ success: true, ...result });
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
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));

    const filters: any = {};
    if (req.query.materiaId) filters.materiaId = Number(req.query.materiaId);
    if (req.query.profesorId) filters.profesorId = Number(req.query.profesorId);
    if (req.query.tipo) filters.tipo = req.query.tipo as TipoMaterial;
    if (req.query.query || req.query.q) filters.query = (req.query.query || req.query.q) as string;

    const result = await materialService.getMaterialesForAlumno(alumnoId, filters, page, limit);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

// Materiales de una comisión específica
export async function getMaterialsByComision(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionId = parseInt(req.params.comisionId);
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));

    const result = await materialService.getMaterialesByComision(comisionId, page, limit);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}
