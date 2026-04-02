import { Router } from 'express';
import * as comisionController from '../controllers/comision.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';

const router = Router();

router.use(authenticate);

// === ADMIN: gestión de comisiones ===
router.get('/', roleMiddleware(['ADMIN']), comisionController.getAllComisiones);
router.post('/', roleMiddleware(['ADMIN']), comisionController.createComision);
router.put('/:id', roleMiddleware(['ADMIN']), comisionController.updateComision);
router.delete('/:id', roleMiddleware(['ADMIN']), comisionController.deleteComision);

// === ADMIN: gestión de materias dentro de comisiones ===
router.post('/:id/materias', roleMiddleware(['ADMIN']), comisionController.addMateriaToComision);
router.put('/materias/:comisionMateriaId', roleMiddleware(['ADMIN']), comisionController.updateComisionMateria);
router.delete('/materias/:comisionMateriaId', roleMiddleware(['ADMIN']), comisionController.removeMateriaFromComision);

// === ADMIN: gestión de alumnos en comisiones ===
router.post('/:id/alumnos', roleMiddleware(['ADMIN']), comisionController.addAlumnoToComision);
router.delete('/:id/alumnos/:alumnoId', roleMiddleware(['ADMIN']), comisionController.removeAlumnoFromComision);

// === PROFESOR: ver sus comisiones/materias ===
router.get('/profesor', roleMiddleware(['PROFESOR']), comisionController.getComisionesProfesor);

// === ALUMNO: ver sus comisiones ===
router.get('/alumno', roleMiddleware(['ALUMNO']), comisionController.getComisionesAlumno);

// === General: detalle de una comisión ===
router.get('/:id', comisionController.getComisionById);

export default router;
