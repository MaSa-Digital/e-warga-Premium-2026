import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';

export function requirePermission(featureKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: req.user.tenantId } });
    const plan = tenant?.planId ? await prisma.plan.findUnique({ where: { id: tenant.planId } }) : null;
    const menuKeys = Array.isArray(plan?.menuKeys) ? (plan!.menuKeys as string[]) : [];

    if (!menuKeys.includes(featureKey)) {
      res.status(403).json({
        error: `Fitur '${featureKey}' tidak tersedia di paket saat ini (${plan?.name || 'Starter'}).`,
      });
      return;
    }

    if (req.user.role === 'admin') {
      next();
      return;
    }

    if (Array.isArray(req.user.allowedMenus) && req.user.allowedMenus.includes(featureKey)) {
      next();
      return;
    }

    res.status(403).json({
      error: `Akses ditolak: Anda tidak memiliki izin untuk mengakses fitur '${featureKey}'.`,
    });
  };
}
