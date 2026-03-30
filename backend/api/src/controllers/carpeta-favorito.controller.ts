import { Request, Response, NextFunction } from 'express';
import * as carpetaService from '../services/carpeta-favorito.service';

// GET /carpetas - Obtener todas las carpetas del usuario
export async function getCarpetas(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const carpetas = await carpetaService.getCarpetasByUser(userId);
    res.json(carpetas);
  } catch (error) {
    next(error);
  }
}

// GET /carpetas/:id - Obtener detalle de una carpeta con sus favoritos
export async function getCarpetaById(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const id = parseInt(req.params.id);

    const carpeta = await carpetaService.getCarpetaById(id, userId);
    res.json(carpeta);
  } catch (error) {
    next(error);
  }
}

// POST /carpetas - Crear una nueva carpeta
export async function createCarpeta(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const { nombre, color } = req.body;

    const carpeta = await carpetaService.createCarpeta({
      nombre,
      color,
      userId,
    });

    res.status(201).json(carpeta);
  } catch (error) {
    next(error);
  }
}

// PUT /carpetas/:id - Actualizar una carpeta
export async function updateCarpeta(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const id = parseInt(req.params.id);
    const updateData = req.body;

    const carpeta = await carpetaService.updateCarpeta(id, userId, updateData);
    res.json(carpeta);
  } catch (error) {
    next(error);
  }
}

// DELETE /carpetas/:id - Eliminar una carpeta
export async function deleteCarpeta(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const id = parseInt(req.params.id);

    await carpetaService.deleteCarpeta(id, userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// PUT /carpetas/mover-favorito - Mover un favorito a una carpeta
export async function moverFavorito(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const { favoritoId, carpetaId } = req.body;

    const favorito = await carpetaService.moverFavoritoACarpeta(
      favoritoId,
      userId,
      carpetaId === undefined ? null : carpetaId
    );

    res.json(favorito);
  } catch (error) {
    next(error);
  }
}

// GET /carpetas/sin-carpeta - Obtener favoritos sin carpeta
export async function getFavoritosSinCarpeta(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await carpetaService.getFavoritosSinCarpeta(userId, page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

// GET /carpetas/colores - Obtener colores predefinidos
export async function getColores(req: Request, res: Response) {
  res.json(carpetaService.COLORES_CARPETA);
}
