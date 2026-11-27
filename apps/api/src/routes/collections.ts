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
  dueTemplates: prisma.dueTemplate,
  rumahDuesBatches: prisma.rumahDuesBatch,
  rumahDuesItems: prisma.rumahDuesItem,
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
  suratTemplates: prisma.suratTemplate,
};

// Migrasi dari 8 jenis surat yang dulu hardcode di LetterManagementPage/LetterPreview — dipakai
// untuk mengisi otomatis surat_templates milik tenant baru yang belum punya template sama sekali,
// supaya fitur Kelola Surat tetap langsung bisa dipakai tanpa admin harus input ulang dari nol.
const DEFAULT_SURAT_TEMPLATES: Array<{ nama: string; fields: any[]; bodyTemplate: string; urutan: number }> = [
  {
    nama: 'Surat Pengantar KTP',
    urutan: 1,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Tempat, Tgl Lahir : [TTL]</p>' +
      '<p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Pekerjaan : [PEKERJAAN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Orang tersebut di atas adalah benar warga kami yang bertempat tinggal di alamat tersebut dan memiliki kelakuan baik dalam kehidupan bermasyarakat.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Pengantar KK',
    urutan: 2,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Tempat, Tgl Lahir : [TTL]</p>' +
      '<p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Pekerjaan : [PEKERJAAN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Orang tersebut di atas adalah benar warga kami yang bertempat tinggal di alamat tersebut dan memiliki kelakuan baik dalam kehidupan bermasyarakat.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Keterangan Domisili',
    urutan: 3,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Tempat, Tgl Lahir : [TTL]</p>' +
      '<p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Pekerjaan : [PEKERJAAN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Adalah benar berdomisili/bertempat tinggal di alamat tersebut di atas.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Keterangan Tidak Mampu',
    urutan: 4,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Tempat, Tgl Lahir : [TTL]</p>' +
      '<p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Pekerjaan : [PEKERJAAN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Adalah benar warga kami yang termasuk dalam kategori keluarga kurang/tidak mampu.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Keterangan Banjir',
    urutan: 5,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Adalah benar rumah/tempat tinggal warga tersebut termasuk dalam wilayah yang terdampak banjir.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Pengantar Nikah',
    urutan: 6,
    fields: [],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama Lengkap : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Tempat, Tgl Lahir : [TTL]</p>' +
      '<p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Pekerjaan : [PEKERJAAN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Adalah benar warga kami dan bermaksud untuk melangsungkan pernikahan.</p>' +
      '<p>Keperluan : <strong><em>[KEPERLUAN]</em></strong></p>' +
      '<p>Demikian surat pengantar ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Keterangan Kematian',
    urutan: 7,
    fields: [
      { key: 'TANGGAL_MENINGGAL', label: 'Hari / Tanggal Meninggal', type: 'date', required: true },
      { key: 'TEMPAT_MENINGGAL', label: 'Tempat Meninggal', type: 'text', required: true },
      { key: 'PENYEBAB', label: 'Penyebab', type: 'text', required: false },
    ],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Jenis Kelamin : [JENIS_KELAMIN]</p><p>Alamat : [ALAMAT]</p>' +
      '<p>Telah meninggal dunia pada:</p>' +
      '<p>Hari / Tanggal : [TANGGAL_MENINGGAL]</p><p>Tempat : [TEMPAT_MENINGGAL]</p><p>Penyebab : [PENYEBAB]</p>' +
      '<p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
  {
    nama: 'Surat Keterangan Pindah',
    urutan: 8,
    fields: [{ key: 'ALAMAT_TUJUAN', label: 'Alamat Tujuan', type: 'textarea', required: true }],
    bodyTemplate:
      '<p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa [KELURAHAN], Kecamatan [KECAMATAN], dengan ini menerangkan bahwa:</p>' +
      '<p>Nama : <strong>[NAMA]</strong></p><p>NIK : [NIK]</p><p>Alamat Asal : [ALAMAT]</p>' +
      '<p>Akan pindah ke alamat:</p>' +
      '<p>Alamat Tujuan : [ALAMAT_TUJUAN]</p><p>Alasan Pindah : [KEPERLUAN]</p>' +
      '<p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>',
  },
];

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

  if (collection === 'suratTemplates' && typeof data.fields === 'string') {
    try {
      data.fields = JSON.parse(data.fields);
    } catch {
      data.fields = [];
    }
  }
  if (collection === 'letters' && typeof data.fieldData === 'string') {
    try {
      data.fieldData = JSON.parse(data.fieldData);
    } catch {
      data.fieldData = {};
    }
  }

  const intFields = ['month', 'year', 'amount', 'quantity', 'unitPrice', 'purchasePrice', 'pricePerKg', 'totalValue', 'order', 'nominal', 'tanggalPenagihan', 'bulanPenagihan', 'urutan'];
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

const STAFF_ROLES = new Set(['admin', 'sekretaris', 'sekertaris', 'bendahara', 'humas', 'petugas', 'staff', 'satpam']);
const FINANCE_ROLES = new Set(['admin', 'bendahara']);
const LETTER_STAFF_ROLES = new Set(['admin', 'sekretaris', 'sekertaris', 'staff']);

function isStaff(role?: string): boolean {
  return STAFF_ROLES.has(role || '');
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
    let rows = await delegate.findMany({
      where: { tenantId },
      orderBy: collection === 'activityLogs' ? { timestamp: 'desc' } : { createdAt: 'desc' },
    });
    if (collection === 'suratTemplates' && rows.length === 0) {
      await prisma.suratTemplate.createMany({
        data: DEFAULT_SURAT_TEMPLATES.map((t) => ({ ...t, tenantId })),
      });
      rows = await delegate.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' } });
    }

    // IDOR / Data exposure prevention for sensitive collections
    if (collection === 'users' && req.user?.role !== 'admin' && !isStaff(req.user?.role)) {
      // Non-staff residents can only view their own user account
      rows = rows.filter((r) => r.id === req.user?.id);
    } else if (collection === 'letters' && req.user?.role === 'warga') {
      // Residents can only view their own letters
      rows = rows.filter(
        (r) => r.nik === req.user?.username || (req.user?.residentId && r.residentId === req.user.residentId)
      );
    }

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

  // BFLA: Only staff/admin may perform bulk operations
  if (!isStaff(req.user?.role)) {
    res.status(403).json({ error: 'Akses ditolak: Operasi bulk hanya diperbolehkan untuk pengurus RT.' });
    return;
  }
  if (collection === 'users' && req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat membuat banyak user sekaligus.' });
    return;
  }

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

  const userRole = req.user?.role || '';

  // BFLA Access Control per collection
  if (collection === 'users') {
    if (userRole !== 'admin') {
      res.status(403).json({ error: 'Hanya Admin yang berwenang membuat user baru.' });
      return;
    }
  } else if (['kasRT', 'kasGang', 'socialFund', 'dueTemplates', 'dues', 'rumahDuesBatches', 'rumahDuesItems', 'bankSampah'].includes(collection)) {
    if (!FINANCE_ROLES.has(userRole)) {
      res.status(403).json({ error: 'Hanya Admin dan Bendahara yang berwenang mencatat transaksi atau tagihan keuangan.' });
      return;
    }
  } else if (['suratTemplates', 'waTemplates', 'waLogs', 'trashSchedules', 'garbageSchedules', 'organization', 'assets'].includes(collection)) {
    if (!isStaff(userRole)) {
      res.status(403).json({ error: 'Hanya pengurus RT yang berwenang mengelola data ini.' });
      return;
    }
  } else if (['announcements', 'activities', 'residents'].includes(collection)) {
    if (!isStaff(userRole)) {
      res.status(403).json({ error: 'Hanya pengurus RT yang berwenang menambahkan pengumuman, kegiatan, atau data warga.' });
      return;
    }
  }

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

    if (collection === 'letters') {
      if (userRole === 'warga') {
        // Enforce safe status and identity ownership for resident requests
        data.status = 'Menunggu Persetujuan';
        if (req.user?.residentId) data.residentId = req.user.residentId;
        if (req.user?.username) data.nik = req.user.username;
      }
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

  const userRole = req.user?.role || '';

  try {
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing || existing.tenantId !== tenantId) {
      res.status(404).json({ error: 'Data tidak ditemukan' });
      return;
    }

    // BFLA & BOPLA checks per collection
    if (collection === 'users') {
      if (userRole !== 'admin') {
        if (existing.id !== req.user?.id) {
          res.status(403).json({ error: 'Anda hanya dapat memperbarui profil akun Anda sendiri.' });
          return;
        }
      }
    } else if (['kasRT', 'kasGang', 'socialFund', 'dueTemplates', 'dues', 'rumahDuesBatches', 'rumahDuesItems', 'bankSampah'].includes(collection)) {
      if (!FINANCE_ROLES.has(userRole)) {
        res.status(403).json({ error: 'Hanya Admin dan Bendahara yang berwenang mengubah transaksi atau tagihan keuangan.' });
        return;
      }
    } else if (collection === 'letters') {
      if (!LETTER_STAFF_ROLES.has(userRole)) {
        res.status(403).json({ error: 'Hanya pengurus RT yang berwenang memproses permohonan surat.' });
        return;
      }
    } else if (['suratTemplates', 'waTemplates', 'waLogs', 'trashSchedules', 'garbageSchedules', 'organization', 'assets', 'announcements', 'activities'].includes(collection)) {
      if (!isStaff(userRole)) {
        res.status(403).json({ error: 'Hanya pengurus RT yang berwenang mengubah data ini.' });
        return;
      }
    } else if (collection === 'residents') {
      if (!isStaff(userRole) && existing.id !== req.user?.residentId) {
        res.status(403).json({ error: 'Akses ditolak.' });
        return;
      }
    }

    const item = req.body || {};
    const data = prepareData(collection, item);

    // Prevent privilege escalation / parameter tampering (BOPLA)
    if (collection === 'users') {
      if (userRole !== 'admin') {
        delete data.role;
        delete data.allowedMenus;
        delete data.tenantId;
        delete data.username;
        delete data.residentId;
        delete data.noKK;
      }
      if (item.password) {
        data.passwordHash = await hashPassword(item.password);
      }
    }

    if (collection === 'residents' && userRole === 'warga') {
      // Warga cannot self-approve their verification status
      delete data.status;
      delete data.tenantId;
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
