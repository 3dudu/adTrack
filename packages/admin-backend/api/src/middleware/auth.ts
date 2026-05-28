import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

export interface AuthRequest extends Request {
  user?: { username: string };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: 'Authentication required' });
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, cfg.admin.jwtSecret) as { username: string };
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ code: 401, message: 'Invalid or expired token' });
  }
}
