import { Request, Response, NextFunction } from 'express';
import * as comisionService from '../services/comision.service';

// ========== COMISIONES (ADMIN) ==========

export async function getAllComisiones(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const result = await comisionService.getAllComisiones(page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getComisionById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const comision = await comisionService.getComisionById(id);
    res.json(comision);
  } catch (error) {
    next(error);
  }
}

export async function createComision(req: Request, res: Response, next: NextFunction) {
  try {
    const { nombre, anio, turno, descripcion } = req.body;
    const comision = await comisionService.createComision({ nombre, anio, turno, descripcion });
    res.status(201).json(comision);
  } catch (error) {
    next(error);
  }
}

export async function updateComision(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const comision = await comisionService.updateComision(id, req.body);
    res.json(comision);
  } catch (error) {
    next(error);
  }
}

export async function deleteComision(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    await comisionService.deleteComision(id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// ========== COMISION-MATERIA (ADMIN) ==========

export async function addMateriaToComision(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionId = parseInt(req.params.id);
    const { materiaId, profesorId } = req.body;
    const result = await comisionService.addMateriaToComision(comisionId, materiaId, profesorId);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateComisionMateria(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionMateriaId = parseInt(req.params.comisionMateriaId);
    const { profesorId } = req.body;
    const result = await comisionService.updateComisionMateria(comisionMateriaId, profesorId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function removeMateriaFromComision(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionMateriaId = parseInt(req.params.comisionMateriaId);
    await comisionService.removeMateriaFromComision(comisionMateriaId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// ========== ALUMNOS EN COMISIONES (ADMIN) ==========

export async function addAlumnoToComision(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionId = parseInt(req.params.id);
    const { alumnoId } = req.body;
    const result = await comisionService.addAlumnoToComision(comisionId, alumnoId);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function removeAlumnoFromComision(req: Request, res: Response, next: NextFunction) {
  try {
    const comisionId = parseInt(req.params.id);
    const alumnoId = parseInt(req.params.alumnoId);
    await comisionService.removeAlumnoFromComision(comisionId, alumnoId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// ========== CONSULTAS PROFESOR ==========

export async function getComisionesProfesor(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const result = await comisionService.getComisionesByProfesor(profesorId);
    res.json({ data: result });
  } catch (error) {
    next(error);
  }
}

// ========== CONSULTAS ALUMNO ==========

export async function getComisionesAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = (req as any).user.id;
    const result = await comisionService.getComisionesByAlumno(alumnoId);
    res.json({ data: result });
  } catch (error) {
    next(error);
  }
}
