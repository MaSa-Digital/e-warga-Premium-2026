import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { getGatewayConfig } from '../lib/payments.js';

const router = Router();

async function activePackages() {
  return prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
}

router.get('/packages', async (_req, res) => {
  res.json(await activePackages());
});

router.get('/plans', async (_req, res) => {
  res.json(await activePackages());
});

router.get('/site', async (_req, res) => {
  const row = await prisma.systemConfig.findUnique({ where: { key: 'site' } });
  const gateway = await getGatewayConfig();
  const tenantCount = await prisma.tenant.count({ where: { status: 'active' } });
  res.json({
    name: 'E-Warga Premium',
    tagline: 'OS komunitas warga untuk Indonesia',
    contactWhatsapp: '6281234567890',
    contactEmail: 'halo@ewarga.id',
    ...(typeof row?.value === 'object' && row.value ? row.value : {}),
    paymentProvider: gateway.provider,
    isSandbox: gateway.isSandbox,
    stats: { tenants: tenantCount },
  });
});

export default router;
