import { Request, Response, NextFunction  } from 'express';
export function logRequest (req: Request, res: Response, next: NextFunction ) {
  const shouldLog = process.env.NODE_ENV !== 'production' || process.env.LOG_REQUESTS === 'true';
  if (!shouldLog) return next();

  const startedAt = Date.now();
  res.on('finish', () => {
    const timestamp = new Date().toISOString();
    const durationMs = Date.now() - startedAt;
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl || req.url} ${res.statusCode} ${durationMs}ms`);
  });
  next();
}
