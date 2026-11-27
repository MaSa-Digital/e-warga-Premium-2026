import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { isPendingResident } from '../lib/residentStatus.js';
import { notifyResidentDecision } from '../lib/notify.js';

const router = Router();
const STAFF = new Set(['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'sekretaris']);

router.post('/:id/verify', requireAuth, async (req, res) => {
  if (!STAFF.has(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus yang dapat memverifikasi warga.' });
    return;
  }
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const approve = Boolean(req.body?.approve);
  const resident = await prisma.resident.findUnique({ where: { id } });
  if (!resident || resident.tenantId !== req.user!.tenantId) {
    res.status(404).json({ error: 'Data warga tidak ditemukan.' });
    return;
  }
  if (!isPendingResident(resident.status)) {
    res.status(400).json({ error: 'Data ini tidak sedang menunggu verifikasi.' });
    return;
  }

  const tenant = await prisma.tenant.findUnique({ where: { id: resident.tenantId } });

  if (approve) {
    await prisma.resident.update({ where: { id }, data: { status: 'Aktif' } });
  } else {
    await prisma.resident.update({ where: { id }, data: { status: 'rejected' } });
  }

  const notify = await notifyResidentDecision({
    tenantId: resident.tenantId,
    tenantName: tenant?.name || tenant?.perumahan || 'komunitas',
    name: resident.kepalaKeluarga || resident.nama || 'Warga',
    phone: resident.noWhatsapp,
    email: resident.email,
    approved: approve,
  });

  res.json({
    success: true,
    status: approve ? 'Aktif' : 'rejected',
    notify,
  });
});

export default router;
