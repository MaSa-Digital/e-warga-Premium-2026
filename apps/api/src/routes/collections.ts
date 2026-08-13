import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/auth.js';
import { optionalAuth, requireAdmin, requireAuth, tenantIdOf } from '../middleware/auth.js';

const router = Router();

type Delegate = {
  findMany: (args?: any) => Promise<any[]>;
  findUnique: (args: any) => Promise<any>;
  create: (args: any) => Promise<any>;
  update: (args: any) => Promise<any>;
  delete: (args: any) => Promise<any>;
  deleteMany: (args?: any) => Promise<any>;
};

const COLLECTION_MAP: Record<string, Delegate> = {
  residents: prisma.resident,
  dues: prisma.due,
  announcements: prisma.announcement,
  activities: prisma.activity,
  kasRT: prisma.kasRT,
  kasGang: prisma.kasGang,
  bankSampah: prisma.bankSampah,
  garbageSchedules: prisma.garbageSchedule,
  letters: prisma.letter,
  suggestions: prisma.suggestion,
  organization: prisma.organizationMember,
  users: prisma.user,
  mudik: prisma.mudik,
  security: prisma.securityGuard,
  guestbook: prisma.guestBook,
  packages: prisma.packageItem,
  socialFund: prisma.socialFund,
  assets: prisma.asset,
  assetLoans: prisma.assetLoan,
  activityLogs: prisma.activityLog,
  waLogs: prisma.waLog,
  waTemplates: prisma.waTemplate,
  trashSchedules: prisma.trashSchedule,
};

const SYSTEM_FIELDS = [
  'createdAt',
  'updatedAt',
  'passwordHash',
  '$id',
  '$createdAt',
  '$updatedAt',
  '$permissions',
  '$databaseId',
  '$collectionId',
];

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] : value || '';
}

function stripSystem(item: Record<string, unknown>) {
  const next = { ...item };
  for (const key of SYSTEM_FIELDS) delete next[key];
  return next;
}

function toClient(collection: string, row: any) {
  if (!row) return row;
  const { passwordHash, createdAt, updatedAt, ...rest } = row;
  if (collection === 'users') {
    return { ...rest, password: undefined };
  }
  return rest;
}

function prepareData(collection: string, item: Record<string, any>) {
  const data = stripSystem(item);
  delete data.id;
  delete data.tenantId;

  if (collection === 'users') {
    if (typeof data.allowedMenus === 'string') {
      try {
        data.allowedMenus = JSON.parse(data.allowedMenus);
      } catch {
        data.allowedMenus = [];
      }
    }
    if (!Array.isArray(data.allowedMenus)) data.allowedMenus = [];
    delete data.password;
  }

  if (collection === 'residents') {
    data.nik = data.nik || '';
    data.nama = data.nama || data.kepalaKeluarga || '';
    data.alamat = data.alamat || '';
    data.noKK = data.noKK || '';
    if (typeof data.members === 'string') {
      try {
        data.members = JSON.parse(data.members);
      } catch {
        data.members = [];
      }
    }
    if (Array.isArray(data.members)) {
      const head = data.members.find((m: any) => m.peran === 'Kepala Keluarga') || data.members[0];
      if (head) {
        data.nik = head.nik || data.nik;
        data.nama = head.nama || data.nama;
        data.tempatLahir = head.tempatLahir || '';
        data.tanggalLahir = head.tanggalLahir || '';
        data.pekerjaan = head.pekerjaan || '';
        let jk = String(head.jenisKelamin || '').trim();
        if (jk.toLowerCase().startsWith('l')) jk = 'Laki-Laki';
        else if (jk.toLowerCase().startsWith('p')) jk = 'Perempuan';
        else jk = 'Laki-Laki';
        data.jenisKelamin = jk;
      }
    }
  }

  if (collection === 'garbageSchedules' && typeof data.gang === 'string') {
    try {
      data.gang = JSON.parse(data.gang);
    } catch {
      data.gang = [];
    }
  }

  const intFields = ['month', 'year', 'amount', 'quantity', 'unitPrice', 'purchasePrice', 'pricePerKg', 'totalValue', 'order'];
  for (const field of intFields) {
    if (data[field] !== undefined && data[field] !== null && data[field] !== '') {
      data[field] = Math.round(Number(data[field]));
    }
  }
  if (data.weight !== undefined && data.weight !== null && data.weight !== '') {
    data.weight = Number(data.weight);
  }

  return data;
}

router.use(optionalAuth);

function requireTenant(req: Parameters<typeof tenantIdOf>[0], res: { status: (n: number) => { json: (b: unknown) => void } }) {
  const tenantId = tenantIdOf(req);
  if (!tenantId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return tenantId;
}

router.get('/:collection', requireAuth, async (req, res) => {
  const collection = param(req.params.collection);
  const delegate = COLLECTION_MAP[collection];
  if (!delegate) {
    res.status(404).json({ error: `Unknown collection: ${collection}` });
    return;
  }
  const tenantId = requireTenant(req, res);
  if (!tenantId) return;
  try {
    const rows = await delegate.findMany({
      where: { tenantId },
      orderBy: collection === 'activityLogs' ? { timestamp: 'desc' } : { createdAt: 'desc' },
    });
    res.json(rows.map((row) => toClient(collection, row)));
  } catch (error) {
    console.error(`Fetch ${collection} error`, error);
    res.status(500).json({ error: `Gagal mengambil data ${collection}` });
  }
});

router.post('/:collection/bulk', requireAuth, async (req, res) => {
  const collection = param(req.params.collection);
  const delegate = COLLECTION_MAP[collection];
  if (!delegate) {
    res.status(404).json({ error: `Unknown collection: ${collection}` });
    return;
  }
  const tenantId = requireTenant(req, res);
  if (!tenantId) return;
  try {
    const items = Array.isArray(req.body) ? req.body : [];
    const created = [];
    for (const item of items) {
      const data = prepareData(collection, item);
      data.tenantId = tenantId;
      if (collection === 'users') {
        data.passwordHash = await hashPassword(item.password || 'changeme');
      }
      const row = await delegate.create({
        data: item.id ? { id: String(item.id), ...data } : data,
      });
      created.push(toClient(collection, row));
    }
    res.json(created);
  } catch (error) {
    console.error(`Bulk add ${collection} error`, error);
    res.status(500).json({ error: `Gagal menambah data ${collection}` });
  }
});

router.post('/:collection', requireAuth, async (req, res) => {
  const collection = param(req.params.collection);
  const delegate = COLLECTION_MAP[collection];
  if (!delegate) {
    res.status(404).json({ error: `Unknown collection: ${collection}` });
    return;
  }
  const tenantId = requireTenant(req, res);
  if (!tenantId) return;
  try {
    const item = req.body || {};
    const data = prepareData(collection, item);
    data.tenantId = tenantId;
    if (collection === 'users') {
      if (!item.password) {
        res.status(400).json({ error: 'Password wajib diisi.' });
        return;
      }
      data.passwordHash = await hashPassword(item.password);
    }
    const row = await delegate.create({
      data: item.id ? { id: String(item.id), ...data } : data,
    });
    res.json(toClient(collection, row));
  } catch (error) {
    console.error(`Add ${collection} error`, error);
    res.status(500).json({ error: `Gagal menambah data ${collection}` });
  }
});

router.put('/:collection/:id', requireAuth, async (req, res) => {
  const collection = param(req.params.collection);
  const id = param(req.params.id);
  const delegate = COLLECTION_MAP[collection];
  if (!delegate) {
    res.status(404).json({ error: `Unknown collection: ${collection}` });
    return;
  }
  const tenantId = requireTenant(req, res);
  if (!tenantId) return;
  try {
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing || existing.tenantId !== tenantId) {
      res.status(404).json({ error: 'Data tidak ditemukan' });
      return;
    }
    const item = req.body || {};
    const data = prepareData(collection, item);
    if (collection === 'users') {
      if (item.password) {
        data.passwordHash = await hashPassword(item.password);
      }
    }
    const row = await delegate.update({
      where: { id },
      data,
    });
    res.json(toClient(collection, row));
  } catch (error) {
    console.error(`Update ${collection} error`, error);
    res.status(500).json({ error: `Gagal memperbarui data ${collection}` });
  }
});

router.delete('/:collection/:id', requireAuth, requireAdmin, async (req, res) => {
  const collection = param(req.params.collection);
  const id = param(req.params.id);
  const delegate = COLLECTION_MAP[collection];
  if (!delegate) {
    res.status(404).json({ error: `Unknown collection: ${collection}` });
    return;
  }
  const tenantId = requireTenant(req, res);
  if (!tenantId) return;
  try {
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing || existing.tenantId !== tenantId) {
      res.status(404).json({ error: 'Data tidak ditemukan' });
      return;
    }
    await delegate.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error(`Delete ${collection} error`, error);
    res.status(500).json({ error: `Gagal menghapus data ${collection}` });
  }
});

export default router;
