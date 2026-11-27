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

router.get('/tenant-profile', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  try {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      res.status(404).json({ error: 'Tenant tidak ditemukan' });
      return;
    }
    res.json({
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      perumahan: tenant.perumahan,
      rt: tenant.rt,
      rw: tenant.rw,
      kelurahan: tenant.kelurahan,
      kecamatan: tenant.kecamatan,
      kota: tenant.kota,
      provinsi: tenant.provinsi,
      latitude: tenant.latitude,
      longitude: tenant.longitude,
      ownerName: tenant.ownerName,
      ownerEmail: tenant.ownerEmail,
      ownerPhone: tenant.ownerPhone,
    });
  } catch (error) {
    console.error('Get tenant profile error', error);
    res.status(500).json({ error: 'Gagal mengambil profil tenant' });
  }
});

router.put('/tenant-profile', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat mengubah profil komunitas.' });
    return;
  }
  try {
    const {
      name,
      perumahan,
      rt,
      rw,
      kelurahan,
      kecamatan,
      kota,
      provinsi,
      latitude,
      longitude,
      ownerName,
      ownerEmail,
      ownerPhone,
    } = req.body || {};

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        name: name !== undefined ? String(name) : undefined,
        perumahan: perumahan !== undefined ? String(perumahan) : undefined,
        rt: rt !== undefined ? String(rt) : undefined,
        rw: rw !== undefined ? String(rw) : undefined,
        kelurahan: kelurahan !== undefined ? String(kelurahan) : undefined,
        kecamatan: kecamatan !== undefined ? String(kecamatan) : undefined,
        kota: kota !== undefined ? String(kota) : undefined,
        provinsi: provinsi !== undefined ? String(provinsi) : undefined,
        latitude: latitude !== undefined && latitude !== null && latitude !== '' ? parseFloat(String(latitude)) : null,
        longitude: longitude !== undefined && longitude !== null && longitude !== '' ? parseFloat(String(longitude)) : null,
        ownerName: ownerName !== undefined ? String(ownerName) : undefined,
        ownerEmail: ownerEmail !== undefined ? String(ownerEmail) : undefined,
        ownerPhone: ownerPhone !== undefined ? String(ownerPhone) : undefined,
      },
    });

    if (req.user?.id) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: {
          name: ownerName !== undefined ? String(ownerName) : undefined,
          email: ownerEmail !== undefined ? String(ownerEmail) : undefined,
        },
      });
    }

    res.json(updated);
  } catch (error) {
    console.error('Save tenant profile error', error);
    res.status(500).json({ error: 'Gagal menyimpan profil tenant' });
  }
});

router.get('/wa-config', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  if (!['admin', 'sekretaris', 'petugas', 'staff'].includes(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus yang berwenang melihat konfigurasi WhatsApp.' });
    return;
  }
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
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat mengubah konfigurasi WhatsApp gateway.' });
    return;
  }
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
  if (!['admin', 'sekretaris', 'humas', 'staff'].includes(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus yang berwenang melihat template WhatsApp.' });
    return;
  }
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
  if (!['admin', 'sekretaris', 'humas', 'staff'].includes(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus yang berwenang menyimpan template WhatsApp.' });
    return;
  }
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
  if (!['admin', 'bendahara'].includes(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya Admin dan Bendahara yang berwenang mengubah pengaturan dana sosial.' });
    return;
  }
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
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang berwenang mengubah pengaturan sistem.' });
    return;
  }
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

router.get('/ai-config', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang berwenang melihat konfigurasi AI.' });
    return;
  }
  try {
    const config = await prisma.aiConfig.findUnique({ where: { tenantId } });
    if (!config) {
      const globalKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
      res.json({
        provider: 'Gemini',
        apiKey: '',
        model: 'gemini-2.5-flash',
        isEnabled: true,
        hasKey: Boolean(globalKey),
        isGlobalFallback: Boolean(globalKey),
      });
      return;
    }
    const globalKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    const maskedKey = config.apiKey ? '••••••••' + config.apiKey.slice(-4) : '';
    res.json({
      provider: config.provider || 'Gemini',
      apiKey: maskedKey,
      model: config.model || 'gemini-2.5-flash',
      isEnabled: config.isEnabled ?? true,
      hasKey: Boolean(config.apiKey || globalKey),
      isGlobalFallback: !config.apiKey && Boolean(globalKey),
    });
  } catch (error) {
    console.error('Get AI config error', error);
    res.status(500).json({ error: 'Gagal mengambil konfigurasi AI' });
  }
});

router.put('/ai-config', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang berwenang mengubah konfigurasi AI.' });
    return;
  }
  try {
    const { provider, apiKey, model, isEnabled } = req.body || {};
    let safeApiKey = String(apiKey || '').trim();

    // Preserve existing key if the frontend sent back the masked bullet string
    if (safeApiKey.startsWith('••••')) {
      const existing = await prisma.aiConfig.findUnique({ where: { tenantId } });
      safeApiKey = existing?.apiKey || '';
    }

    const config = await prisma.aiConfig.upsert({
      where: { tenantId },
      update: {
        provider: provider || 'Gemini',
        apiKey: safeApiKey,
        model: String(model || 'gemini-2.5-flash').trim(),
        isEnabled: Boolean(isEnabled ?? true),
      },
      create: {
        tenantId,
        provider: provider || 'Gemini',
        apiKey: safeApiKey,
        model: String(model || 'gemini-2.5-flash').trim(),
        isEnabled: Boolean(isEnabled ?? true),
      },
    });
    const globalKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    const maskedKey = config.apiKey ? '••••••••' + config.apiKey.slice(-4) : '';
    res.json({
      provider: config.provider,
      apiKey: maskedKey,
      model: config.model,
      isEnabled: config.isEnabled,
      hasKey: Boolean(config.apiKey || globalKey),
      isGlobalFallback: !config.apiKey && Boolean(globalKey),
    });
  } catch (error) {
    console.error('Save AI config error', error);
    res.status(500).json({ error: 'Gagal menyimpan konfigurasi AI' });
  }
});

router.post('/ai-config/test', async (req, res) => {
  const tenantId = tid(req, res);
  if (!tenantId) return;
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang berwenang menguji API key AI.' });
    return;
  }
  try {
    let apiKey = String(req.body?.apiKey || '').trim();
    let model = String(req.body?.model || '').trim();

    if (!apiKey || apiKey.startsWith('••••')) {
      const config = await prisma.aiConfig.findUnique({ where: { tenantId } });
      apiKey = config?.apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
      if (!model) model = config?.model || 'gemini-2.5-flash';
    }
    if (!model) model = 'gemini-2.5-flash';

    if (!apiKey) {
      res.status(400).json({ error: 'Gemini API Key belum diisi.' });
      return;
    }

    const testUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(testUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Respond with OK' }] }],
        generationConfig: { maxOutputTokens: 10 },
      }),
    });

    const data = (await response.json()) as any;
    if (!response.ok) {
      const errorMsg = data?.error?.message || `HTTP ${response.status}: Tes API Key gagal.`;
      res.status(400).json({ error: errorMsg });
      return;
    }

    res.json({ success: true, message: `Koneksi berhasil ke model ${model}!` });
  } catch (error: any) {
    console.error('Test AI config error', error);
    res.status(500).json({ error: error?.message || 'Gagal menguji koneksi API Key Gemini' });
  }
});

router.get('/ai-models', async (req, res) => {
  res.json([
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Rekomendasi - Cepat & Akurat)' },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro (Kualitas Tinggi & Reasoning)' },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Preview)' },
  ]);
});

export default router;
