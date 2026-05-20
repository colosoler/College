import { Router } from 'express';
import * as materialController from '../controllers/material.controller';
import { validate } from '../middlewares/validation.middleware';
import { createMaterialSchema, updateMaterialSchema } from '../validations/material.validation';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { fileUpload, handleUploadError } from '../middlewares/upload.middleware';

const router = Router();

// Rutas específicas ANTES de /:id para evitar conflictos
// Estadisticas del profesor autenticado
router.get('/profesor/stats', authenticate, authorize('PROFESOR', 'ADMIN'), materialController.getProfesorStats);

// Materiales del profesor autenticado
router.get('/profesor', authenticate, authorize('PROFESOR', 'ADMIN'), materialController.getMaterialsByProfesor);

// Materiales para el alumno (de sus comisiones)
router.get('/alumno', authenticate, authorize('ALUMNO', 'ADMIN'), materialController.getMaterialsForAlumno);

// Materiales por comision
router.get('/comision/:comisionId', authenticate, materialController.getMaterialsByComision);

// Busqueda de materiales con filtros
router.get('/search', authenticate, materialController.findMaterials);

// Subida de archivos
router.post(
  '/upload',
  authenticate,
  authorize('PROFESOR', 'ADMIN'),
  fileUpload.single('archivo'),
  handleUploadError,
  materialController.uploadMaterialFile
);

router.get('/:id/file-url', authenticate, materialController.getMaterialPdfUrl);
router.get('/:id/file', authenticate, materialController.getMaterialPdfFile);

// Rutas genéricas
router.get('/', authenticate, (req, res, next) => {
    if (Object.keys(req.query).length > 0) {
        materialController.findMaterials(req, res, next);
    } else {
        materialController.getAllMaterials(req, res, next);
    }
});

router.get('/:id', authenticate, materialController.getMaterialById);

// Crear material
router.post(
  '/',
  authenticate,
  authorize('PROFESOR', 'ADMIN'),
  validate(createMaterialSchema),
  materialController.createMaterial
);

router.put('/:id', authenticate, authorize('PROFESOR', 'ADMIN'), validate(updateMaterialSchema), materialController.updateMaterial);

router.delete('/:id', authenticate, authorize('PROFESOR', 'ADMIN'), materialController.deleteMaterial);

export const materialRoutes = router;
