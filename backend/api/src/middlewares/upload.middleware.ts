import CloudinaryStorage from 'multer-storage-cloudinary';
import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import cloudinary from '../config/cloudinary';
import { CloudinaryParams } from '../types/upload.types';

export const MAX_MATERIAL_PDF_SIZE = 50 * 1024 * 1024;

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'user_profiles',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'fill' }],
  } as CloudinaryParams,
});

export const upload = multer({ storage });

const fileStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'user_files',
    allowed_formats: ['pdf'],
    resource_type: 'raw',
    type: 'upload', 
  } as CloudinaryParams,
});

export const fileUpload = multer({
  storage: fileStorage,
  limits: { fileSize: MAX_MATERIAL_PDF_SIZE },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Solo se permiten archivos PDF');
      (error as any).statusCode = 400;
      return cb(error);
    }

    cb(null, true);
  },
});

export const memoryPdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MATERIAL_PDF_SIZE },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Solo se permiten archivos PDF');
      (error as any).statusCode = 400;
      return cb(error);
    }

    cb(null, true);
  },
});

export const handleUploadError = (err: any, _req: Request, res: Response, next: NextFunction) => {
  if (!err) return next();

  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'El archivo no puede superar los 50 MB',
    });
  }

  return res.status(err.statusCode || 400).json({
    success: false,
    message: err.message || 'Error al subir el archivo',
  });
};
