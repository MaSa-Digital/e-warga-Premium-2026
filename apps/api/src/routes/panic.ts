import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, tenantIdOf } from '../middleware/auth.js';
import { notifyPanicAlert } from '../lib/notify.js';
import { panicLimiter } from '../middleware/rateLimiter.js';

const router = Router();

const MONITOR_ROLES = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'];

function alertId(req: { params: { id?: string | string[] } }) {
  const value = req.params.id;
  return Array.isArray(value) ? value[0] : value || '';
}

const ACTIVE_WINDOW_MS = 2 * 60 * 1000;

function canMonitor(role: string) {
  return MONITOR_ROLES.includes(role);
}

function toClient(row: any) {
  if (!row) return row;
  return {
    ...row,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
    acknowledgedAt: row.acknowledgedAt instanceof Date ? row.acknowledgedAt.toISOString() : row.acknowledgedAt,
    resolvedAt: row.resolvedAt instanceof Date ? row.resolvedAt.toISOString() : row.resolvedAt,
  };
}

router.post('/', requireAuth, panicLimiter, async (req, res) => {
  const tenantId = tenantIdOf(req);
  if (!tenantId || !req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const latitude = req.body?.latitude != null ? Number(req.body.latitude) : null;
  const longitude = req.body?.longitude != null ? Number(req.body.longitude) : null;
  const accuracy = req.body?.accuracy != null ? Number(req.body.accuracy) : null;
  const phone = String(req.body?.phone || '').trim();
  const message = String(req.body?.message || 'DARURAT').trim() || 'DARURAT';

  let address = '';
  let blok = '';
  let noRumah = '';
  let residentPhone = phone;

  if (req.user.residentId) {
    const resident = await prisma.resident.findFirst({
      where: { id: req.user.residentId, tenantId },
    });
    if (resident) {
      blok = resident.blok || '';
      noRumah = resident.noRumah || '';
      address = [resident.alamat, blok && noRumah ? `Blok ${blok} No ${noRumah}` : blok || noRumah, resident.gang]
        .filter(Boolean)
        .join(', ');
      if (!residentPhone) residentPhone = resident.noWhatsapp || '';
    }
  }

  const recent = await prisma.panicAlert.findFirst({
    where: {
      tenantId,
      userId: req.user.id,
      status: 'active',
      createdAt: { gte: new Date(Date.now() - ACTIVE_WINDOW_MS) },
    },
    orderBy: { createdAt: 'desc' },
  });

  try {
    if (recent) {
      const updated = await prisma.panicAlert.update({
        where: { id: recent.id },
        data: {
          latitude: Number.isFinite(latitude as number) ? latitude : recent.latitude,
          longitude: Number.isFinite(longitude as number) ? longitude : recent.longitude,
          accuracy: Number.isFinite(accuracy as number) ? accuracy : recent.accuracy,
          phone: residentPhone || recent.phone,
          address: address || recent.address,
          blok: blok || recent.blok,
          noRumah: noRumah || recent.noRumah,
          message,
        },
      });
      res.json({ ...toClient(updated), refreshed: true });
      return;
    }

    const created = await prisma.panicAlert.create({
      data: {
        tenantId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        residentId: req.user.residentId || null,
        phone: residentPhone,
        address,
        blok,
        noRumah,
        latitude: Number.isFinite(latitude as number) ? latitude : null,
        longitude: Number.isFinite(longitude as number) ? longitude : null,
        accuracy: Number.isFinite(accuracy as number) ? accuracy : null,
        message,
        status: 'active',
      },
    });

    await prisma.activityLog.create({
      data: {
        tenantId,
        action: 'PANIC',
        module: 'Keamanan',
        description: `Sinyal darurat dari ${req.user.name}${address ? ` (${address})` : ''}`,
        user: req.user.name,
        timestamp: new Date().toISOString(),
      },
    });

    notifyPanicAlert({
      tenantId,
      tenantName: req.user.tenantName,
      userName: req.user.name,
      address,
      phone: residentPhone,
      latitude: created.latitude,
      longitude: created.longitude,
    }).catch((error) => console.error('[panic] notify failed', error));

    res.status(201).json({ ...toClient(created), refreshed: false });
  } catch (error) {
    console.error('Trigger panic error', error);
    res.status(500).json({ error: 'Gagal mengirim sinyal darurat.' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  const tenantId = tenantIdOf(req);
  if (!tenantId || !req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  if (!canMonitor(req.user.role)) {
    res.status(403).json({ error: 'Tidak punya izin melihat sinyal darurat.' });
    return;
  }

  const status = typeof req.query.status === 'string' ? req.query.status : '';
  try {
    const rows = await prisma.panicAlert.findMany({
      where: {
        tenantId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json(rows.map(toClient));
  } catch (error) {
    console.error('List panic error', error);
    res.status(500).json({ error: 'Gagal mengambil data sinyal darurat.' });
  }
});

router.post('/:id/acknowledge', requireAuth, async (req, res) => {
  const tenantId = tenantIdOf(req);
  if (!tenantId || !req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  if (!canMonitor(req.user.role)) {
    res.status(403).json({ error: 'Tidak punya izin menangani sinyal darurat.' });
    return;
  }

  try {
    const existing = await prisma.panicAlert.findFirst({
      where: { id: alertId(req), tenantId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Sinyal tidak ditemukan.' });
      return;
    }
    if (existing.status === 'resolved') {
      res.status(400).json({ error: 'Sinyal sudah diselesaikan.' });
      return;
    }
    const updated = await prisma.panicAlert.update({
      where: { id: existing.id },
      data: {
        status: 'acknowledged',
        acknowledgedBy: req.user.name,
        acknowledgedAt: new Date(),
      },
    });
    res.json(toClient(updated));
  } catch (error) {
    console.error('Acknowledge panic error', error);
    res.status(500).json({ error: 'Gagal menandai sinyal ditangani.' });
  }
});

router.post('/:id/resolve', requireAuth, async (req, res) => {
  const tenantId = tenantIdOf(req);
  if (!tenantId || !req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  if (!canMonitor(req.user.role)) {
    res.status(403).json({ error: 'Tidak punya izin menyelesaikan sinyal darurat.' });
    return;
  }

  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

  try {
    const existing = await prisma.panicAlert.findFirst({
      where: { id: alertId(req), tenantId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Sinyal tidak ditemukan.' });
      return;
    }
    const updated = await prisma.panicAlert.update({
      where: { id: existing.id },
      data: {
        status: 'resolved',
        resolvedBy: req.user.name,
        resolvedAt: new Date(),
        notes: notes || existing.notes,
        acknowledgedBy: existing.acknowledgedBy || req.user.name,
        acknowledgedAt: existing.acknowledgedAt || new Date(),
      },
    });
    res.json(toClient(updated));
  } catch (error) {
    console.error('Resolve panic error', error);
    res.status(500).json({ error: 'Gagal menyelesaikan sinyal darurat.' });
  }
});

export default router;
