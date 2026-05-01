import { Router } from 'express';
import * as actividadController from '../controllers/actividad.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validation.middleware';
import { createActividadSchema, submitActividadSchema } from '../validations/actividad.validation';

const router = Router();

router.use(authenticate);

router.get('/profesor', authorize('PROFESOR'), actividadController.getActividadesProfesor);
router.get('/profesor/:id', authorize('PROFESOR'), actividadController.getActividadProfesor);
router.post('/', authorize('PROFESOR'), validate(createActividadSchema), actividadController.createActividad);

router.get('/alumno', authorize('ALUMNO'), actividadController.getActividadesAlumno);
router.get('/alumno/:id', authorize('ALUMNO'), actividadController.getActividadAlumno);
router.post('/:id/responder', authorize('ALUMNO'), validate(submitActividadSchema), actividadController.submitActividad);

export const actividadRoutes = router;
