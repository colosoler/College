import { Request, Response, NextFunction } from 'express';
import * as actividadService from '../services/actividad.service';
import { ActividadEstado, CreateActividadRequest, SubmitActividadRequest } from '../types/actividad.types';

function pagination(req: Request) {
  return {
    page: Math.max(1, parseInt(req.query.page as string) || 1),
    limit: Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10)),
  };
}

function filtersFromQuery(req: Request) {
  return {
    comisionId: req.query.comisionId ? Number(req.query.comisionId) : undefined,
    materiaId: req.query.materiaId ? Number(req.query.materiaId) : undefined,
    comisionMateriaId: req.query.comisionMateriaId ? Number(req.query.comisionMateriaId) : undefined,
    query: (req.query.query || req.query.q) as string | undefined,
    estado: req.query.estado as ActividadEstado | undefined,
  };
}

export async function createActividad(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = req.user!.id;
    const actividad = await actividadService.createActividad(req.body as CreateActividadRequest, profesorId);
    res.status(201).json({
      success: true,
      data: actividad,
      message: 'Actividad creada correctamente',
    });
  } catch (error) {
    next(error);
  }
}

export async function getActividadesProfesor(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = req.user!.id;
    const { page, limit } = pagination(req);
    const result = await actividadService.getActividadesByProfesor(profesorId, filtersFromQuery(req), page, limit);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getActividadProfesor(req: Request, res: Response, next: NextFunction) {
  try {
    const profesorId = req.user!.id;
    const actividad = await actividadService.getActividadForProfesor(Number(req.params.id), profesorId);
    res.json({ success: true, data: actividad });
  } catch (error) {
    next(error);
  }
}

export async function getActividadesAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = req.user!.id;
    const { page, limit } = pagination(req);
    const result = await actividadService.getActividadesForAlumno(alumnoId, filtersFromQuery(req), page, limit);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getActividadAlumno(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = req.user!.id;
    const actividad = await actividadService.getActividadForAlumno(Number(req.params.id), alumnoId);
    res.json({ success: true, data: actividad });
  } catch (error) {
    next(error);
  }
}

export async function submitActividad(req: Request, res: Response, next: NextFunction) {
  try {
    const alumnoId = req.user!.id;
    const actividad = await actividadService.submitActividad(
      Number(req.params.id),
      alumnoId,
      req.body as SubmitActividadRequest
    );
    res.json({
      success: true,
      data: actividad,
      message: 'Actividad entregada correctamente',
    });
  } catch (error) {
    next(error);
  }
}
