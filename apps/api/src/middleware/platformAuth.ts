import type { Request, Response, NextFunction } from 'express';
import { verifyPlatformToken, type PlatformAuthUser } from '../lib/platformAuth.js';

declare global {
  namespace Express {
    interface Request {
      platformAdmin?: PlatformAuthUser;
    }
  }
}

export function requirePlatformAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    req.platformAdmin = verifyPlatformToken(header.slice(7));
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
