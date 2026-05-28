import type { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error('[admin-api] error:', err.message);
  console.error(err.stack);
  res.status(500).json({ code: 500, message: 'Internal server error' });
}
