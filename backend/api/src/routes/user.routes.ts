import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { validate } from '../middlewares/validation.middleware';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { createUserSchema, updateUserSchema } from '../validations/user.validation';
import { upload } from '../middlewares/upload.middleware';
import { updateProfilePicture } from '../controllers/user.controller';


const router = Router();


router.get('/', authenticate, authorize('ADMIN'), userController.getAllUsers);

router.get('/search', authenticate, authorize('ADMIN'), userController.searchUsers);


router.get('/:id', authenticate, userController.getUserById);


router.post('/', authenticate, authorize('ADMIN'), validate(createUserSchema),
userController.createUser);


router.put('/:id', authenticate, authorize('ADMIN', 'ALUMNO', 'PROFESOR'), validate(updateUserSchema),
userController.updateUser);


router.delete('/:id', authenticate, authorize('ADMIN'), userController.deleteUser);

router.put('/:id/profile-picture', authenticate, authorize('ADMIN', 'ALUMNO', 'PROFESOR'), upload.single('image'),
updateProfilePicture
);

router.delete('/:id/profile-picture', authenticate, authorize('ADMIN', 'ALUMNO', 'PROFESOR'), 
userController.deleteProfilePicture
);

export const userRoutes = router;