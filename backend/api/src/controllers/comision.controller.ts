import { Request, Response, NextFunction } from 'express';
import * as comisionService from '../services/comision.service';

// GET /comisiones/profesor - Obtener comisiones del profesor autenticado
export async function getComisionesProfesor(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await comisionService.getComisionesByProfesor(profesorId, page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

// GET /comisiones/alumno - Obtener comisiones donde el alumno está inscrito
export async function getComisionesAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = (req as any).user.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await comisionService.getComisionesByAlumno(alumnoId, page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

// GET /comisiones/:id - Obtener detalle de una comisión
export async function getComisionById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const comision = await comisionService.getComisionById(id);
    res.json(comision);
  } catch (error) {
    next(error);
  }
}

// POST /comisiones - Crear una nueva comisión (solo profesores)
export async function createComision(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const { nombre, codigo, descripcion, anio, cuatrimestre, materiaId } = req.body;

    const comision = await comisionService.createComision({
      nombre,
      codigo,
      descripcion,
      anio,
      cuatrimestre,
      profesorId,
      materiaId,
    });

    res.status(201).json(comision);
  } catch (error) {
    next(error);
  }
}

// PUT /comisiones/:id - Actualizar una comisión
export async function updateComision(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const profesorId = (req as any).user.id;
    const updateData = req.body;

    const comision = await comisionService.updateComision(id, profesorId, updateData);
    res.json(comision);
  } catch (error) {
    next(error);
  }
}

// DELETE /comisiones/:id - Eliminar una comisión
export async function deleteComision(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const profesorId = (req as any).user.id;

    await comisionService.deleteComision(id, profesorId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// POST /comisiones/inscribir - Alumno se inscribe por código
export async function inscribirAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = (req as any).user.id;
    const { codigo } = req.body;

    const inscripcion = await comisionService.inscribirAlumno(codigo, alumnoId);
    res.status(201).json(inscripcion);
  } catch (error) {
    next(error);
  }
}

// DELETE /comisiones/:id/desinscribir - Alumno se desinscribe
export async function desinscribirAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = (req as any).user.id;
    const comisionId = parseInt(req.params.id);

    await comisionService.desinscribirAlumno(comisionId, alumnoId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// POST /comisiones/:id/alumnos - Profesor agrega alumno a comisión
export async function agregarAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const comisionId = parseInt(req.params.id);
    const { email } = req.body;

    const inscripcion = await comisionService.agregarAlumnoAComision(comisionId, profesorId, email);
    res.status(201).json(inscripcion);
  } catch (error) {
    next(error);
  }
}

// DELETE /comisiones/:id/alumnos/:alumnoId - Profesor remueve alumno
export async function removerAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = (req as any).user.id;
    const comisionId = parseInt(req.params.id);
    const alumnoId = parseInt(req.params.alumnoId);

    await comisionService.removerAlumnoDeComision(comisionId, profesorId, alumnoId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
