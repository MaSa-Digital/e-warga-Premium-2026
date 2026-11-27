import { prisma } from './prisma.js';

export async function logPlatformAction(params: {
  adminId: string;
  adminUsername: string;
  action: string;
  targetType?: string;
  targetId?: string;
  description?: string;
  metadata?: unknown;
}) {
  await prisma.platformAuditLog.create({
    data: {
      adminId: params.adminId,
      adminUsername: params.adminUsername,
      action: params.action,
      targetType: params.targetType || '',
      targetId: params.targetId || '',
      description: params.description || '',
      metadata: params.metadata as any,
    },
  });
}
