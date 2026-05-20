import { Request, Response, NextFunction } from 'express';
import { CreateUserRequest, UpdateUserRequest, UserData } from '../types/user.types';
import * as userService from '../services/user.service';

function parsePositiveInt(value: unknown, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function sendUsersResponse(res: Response, result: userService.PaginatedUsers) {
  return res.json({
    success: true,
    data: result.data,
    pagination: result.pagination,
  });
}

export async function getAllUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await userService.getAllUsers({
      page: parsePositiveInt(req.query.page, 1),
      limit: parsePositiveInt(req.query.limit, 20),
      role: req.query.role as string | undefined,
      q: (req.query.q || req.query.query) as string | undefined,
      includeInscripciones:
        req.query.includeInscripciones === 'true' ||
        req.query.include === 'inscripciones' ||
        String(req.query.role || '').toUpperCase() === 'ALUMNO',
    });

    return sendUsersResponse(res, result);
  } catch (error) {
    next(error);
  }
}

export async function searchUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await userService.getAllUsers({
      page: parsePositiveInt(req.query.page, 1),
      limit: parsePositiveInt(req.query.limit, 20),
      q: (req.query.q || req.query.query) as string | undefined,
      role: req.query.role as string | undefined,
      includeInscripciones:
        req.query.includeInscripciones === 'true' ||
        req.query.include === 'inscripciones' ||
        String(req.query.role || '').toUpperCase() === 'ALUMNO',
    });

    return sendUsersResponse(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getUserById(req: Request<{ id: string }>, res: Response<UserData>, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const user = await userService.getUserById(id);
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function createUser(req: Request<{}, any, CreateUserRequest>, res: Response, next: NextFunction) {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req: Request<{ id: string }, any, UpdateUserRequest>, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const user = await userService.updateUser(id, req.body);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'La contrasena es requerida' });
    }
    await userService.deleteUser(id, password);
    res.json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

export async function updateProfilePicture(
  req: Request<{ id: string }>,
  res: Response<{ success: boolean; data?: UserData; message?: string }>,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const file = req.file as any;

    if (!file || !file.path) {
      return res.status(400).json({ success: false, message: 'No se envio ninguna imagen' });
    }

    const updatedUser = await userService.updateUserProfilePicture(Number(id), file.path);

    res.status(200).json({
      success: true,
      data: updatedUser,
      message: 'Foto de perfil actualizada correctamente',
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProfilePicture(
  req: Request<{ id: string }>,
  res: Response<{ success: boolean; message?: string; data?: UserData }>,
  next: NextFunction
) {
  try {
    const id = parseInt(req.params.id);
    const updatedUser = await userService.deleteUserProfilePicture(id);

    res.status(200).json({
      success: true,
      message: 'Foto de perfil eliminada correctamente',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
}
