import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, tenantIdOf } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

function tid(req: Parameters<typeof tenantIdOf>[0], res: { status: (n: number) => { json: (b: unknown) => void } }) {
  const tenantId = tenantIdOf(req);
  if (!tenantId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return tenantId;
}

router.get('/wa-config', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const config = await prisma.waConfig.findUnique({ where: { tenantId } });
    if (!config) {
      res.json({
        id: '1',
        provider: 'Fonnte',
        apiKey: '',
        senderNumber: '',
        status: 'Disconnected',
        updatedAt: new Date().toISOString(),
        dueDate: '10',
      });
      return;
    }
    const { createdAt, tenantId: _t, ...rest } = config;
    res.json({ ...rest, id: rest.id === 'default' ? '1' : rest.id });
  } catch (error) {
    console.error('Get WA config error', error);
    res.status(500).json({ error: 'Gagal mengambil konfigurasi WA' });
  }
});

router.put('/wa-config', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const { provider, apiKey, senderNumber, status, dueDate } = req.body || {};
    const updatedAt = new Date().toISOString();
    const config = await prisma.waConfig.upsert({
      where: { tenantId },
      update: { provider, apiKey, senderNumber, status, dueDate, updatedAt },
      create: {
        tenantId,
        provider: provider || 'Fonnte',
        apiKey: apiKey || '',
        senderNumber: senderNumber || '',
        status: status || 'Disconnected',
        dueDate: dueDate || '10',
        updatedAt,
      },
    });
    const { createdAt, tenantId: _t, ...rest } = config;
    res.json({ ...rest, id: '1' });
  } catch (error) {
    console.error('Save WA config error', error);
    res.status(500).json({ error: 'Gagal menyimpan konfigurasi WA' });
  }
});

router.get('/wa-templates', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const templates = await prisma.waTemplate.findMany({ where: { tenantId }, orderBy: { createdAt: 'asc' } });
    if (templates.length === 0) {
      res.json([
        {
          id: '1',
          name: 'Tagihan Iuran Bulanan',
          category: 'Tagihan',
          content:
            'Halo [NAMA], ini adalah pengingat untuk iuran bulanan Anda di Blok [BLOK] No [NOMOR]. Jatuh tempo tanggal [TGL_JATUH_TEMPO]. Mohon segera melakukan pembayaran. Terima kasih.',
          variables: ['NAMA', 'BLOK', 'NOMOR', 'TGL_JATUH_TEMPO'],
        },
        {
          id: '2',
          name: 'Ajakan Kerja Bakti',
          category: 'Informasi',
          content:
            'Halo [NAMA], mari bergabung dalam kegiatan kerja bakti hari Minggu ini pukul 07.00 di lingkungan kita. Kebersihan adalah tanggung jawab bersama.',
          variables: ['NAMA'],
        },
      ]);
      return;
    }
    res.json(templates.map(({ createdAt, updatedAt, tenantId: _t, ...rest }) => rest));
  } catch (error) {
    console.error('Get WA templates error', error);
    res.status(500).json({ error: 'Gagal mengambil template WA' });
  }
});

router.put('/wa-templates', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const templates = Array.isArray(req.body) ? req.body : [];
    await prisma.waTemplate.deleteMany({ where: { tenantId } });
    const created = [];
    for (const template of templates) {
      const row = await prisma.waTemplate.create({
        data: {
          id: template.id ? String(template.id) : undefined,
          tenantId,
          name: template.name,
          category: template.category || 'Lainnya',
          content: template.content || '',
          variables: template.variables || [],
        },
      });
      const { createdAt, updatedAt, tenantId: _t, ...rest } = row;
      created.push(rest);
    }
    res.json(created);
  } catch (error) {
    console.error('Save WA templates error', error);
    res.status(500).json({ error: 'Gagal menyimpan template WA' });
  }
});

router.get('/social-fund-settings', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const settings = await prisma.socialFundSettings.findUnique({ where: { tenantId } });
    res.json(settings ? { period: settings.period, maxTimes: settings.maxTimes } : { period: 'Sebulan', maxTimes: 2 });
  } catch (error) {
    console.error('Get social fund settings error', error);
    res.status(500).json({ error: 'Gagal mengambil pengaturan dana sosial' });
  }
});

router.put('/social-fund-settings', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const { period, maxTimes } = req.body || {};
    const settings = await prisma.socialFundSettings.upsert({
      where: { tenantId },
      update: { period, maxTimes: Number(maxTimes) },
      create: { tenantId, period: period || 'Sebulan', maxTimes: Number(maxTimes) || 2 },
    });
    res.json({ period: settings.period, maxTimes: settings.maxTimes });
  } catch (error) {
    console.error('Save social fund settings error', error);
    res.status(500).json({ error: 'Gagal menyimpan pengaturan dana sosial' });
  }
});

router.get('/system-flags/:key', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const key = Array.isArray(req.params.key) ? req.params.key[0] : req.params.key;
    const flag = await prisma.systemFlag.findUnique({ where: { tenantId_key: { tenantId, key } } });
    res.json({ value: flag?.value ?? false });
  } catch (error) {
    console.error('Get system flag error', error);
    res.status(500).json({ error: 'Gagal mengambil system flag' });
  }
});

router.put('/system-flags/:key', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const key = Array.isArray(req.params.key) ? req.params.key[0] : req.params.key;
    const value = Boolean(req.body?.value);
    const flag = await prisma.systemFlag.upsert({
      where: { tenantId_key: { tenantId, key } },
      update: { value },
      create: { tenantId, key, value },
    });
    res.json({ value: flag.value });
  } catch (error) {
    console.error('Save system flag error', error);
    res.status(500).json({ error: 'Gagal menyimpan system flag' });
  }
});

export default router;
