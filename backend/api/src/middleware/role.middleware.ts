import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';

export function roleMiddleware(allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;

    if (!user) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({ 
        error: 'No tienes permisos para realizar esta acción',
        requiredRoles: allowedRoles,
        userRole: user.role
      });
    }

    next();
  };
}

// Middleware específico para verificar si es profesor
export function isProfesor(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;

  if (!user) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  if (user.role !== 'PROFESOR' && user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Solo los profesores pueden realizar esta acción' });
  }

  next();
}

// Middleware específico para verificar si es alumno
export function isAlumno(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;

  if (!user) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  if (user.role !== 'ALUMNO' && user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Solo los alumnos pueden realizar esta acción' });
  }

  next();
}
