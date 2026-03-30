import { Router } from 'express';
import * as comisionController from '../controllers/comision.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// === Rutas para PROFESOR ===

// GET /comisiones/profesor - Obtener mis comisiones como profesor
router.get('/profesor', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.getComisionesProfesor);

// POST /comisiones - Crear nueva comisión
router.post('/', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.createComision);

// PUT /comisiones/:id - Actualizar comisión
router.put('/:id', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.updateComision);

// DELETE /comisiones/:id - Eliminar comisión
router.delete('/:id', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.deleteComision);

// POST /comisiones/:id/alumnos - Agregar alumno a comisión
router.post('/:id/alumnos', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.agregarAlumno);

// DELETE /comisiones/:id/alumnos/:alumnoId - Remover alumno de comisión
router.delete('/:id/alumnos/:alumnoId', roleMiddleware(['PROFESOR', 'ADMIN']), comisionController.removerAlumno);

// === Rutas para ALUMNO ===

// GET /comisiones/alumno - Obtener mis comisiones como alumno
router.get('/alumno', roleMiddleware(['ALUMNO', 'ADMIN']), comisionController.getComisionesAlumno);

// POST /comisiones/inscribir - Inscribirse a una comisión por código
router.post('/inscribir', roleMiddleware(['ALUMNO', 'ADMIN']), comisionController.inscribirAlumno);

// DELETE /comisiones/:id/desinscribir - Desinscribirse de una comisión
router.delete('/:id/desinscribir', roleMiddleware(['ALUMNO', 'ADMIN']), comisionController.desinscribirAlumno);

// === Rutas generales ===

// GET /comisiones/:id - Obtener detalle de una comisión
router.get('/:id', comisionController.getComisionById);

export default router;
