import { Router } from 'express';
import * as carpetaController from '../controllers/carpeta-favorito.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Solo alumnos pueden usar carpetas de favoritos
router.use(roleMiddleware(['ALUMNO', 'ADMIN']));

// GET /carpetas/colores - Obtener colores predefinidos
router.get('/colores', carpetaController.getColores);

// GET /carpetas/sin-carpeta - Obtener favoritos sin carpeta
router.get('/sin-carpeta', carpetaController.getFavoritosSinCarpeta);

// GET /carpetas - Obtener todas las carpetas del usuario
router.get('/', carpetaController.getCarpetas);

// GET /carpetas/:id - Obtener detalle de una carpeta
router.get('/:id', carpetaController.getCarpetaById);

// POST /carpetas - Crear una nueva carpeta
router.post('/', carpetaController.createCarpeta);

// PUT /carpetas/mover-favorito - Mover favorito a carpeta
router.put('/mover-favorito', carpetaController.moverFavorito);

// PUT /carpetas/:id - Actualizar una carpeta
router.put('/:id', carpetaController.updateCarpeta);

// DELETE /carpetas/:id - Eliminar una carpeta
router.delete('/:id', carpetaController.deleteCarpeta);

export default router;
