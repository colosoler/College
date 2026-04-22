import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { validate } from '../middlewares/validation.middleware';
import { loginSchema } from '../validations/auth.validation';
// COMENTADO: import { validateRecaptcha } from '../middlewares/recaptcha.middleware';
// COMENTADO: import { googleLoginSchema } from '../validations/auth.validation';

const router = Router();

router.post('/login',
   // COMENTADO: validateRecaptcha,
   validate(loginSchema),
   authController.login
);

// COMENTADO: Ruta de Google Auth removida
// router.post('/google',
//    validate(googleLoginSchema),
//    authController.loginWithGoogle
// );

export const authRoutes = router;
