import { randomBytes } from 'crypto';
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { REQUESTED_STATUS } from '../lib/residentStatus.js';

const router = Router();
const STAFF = new Set(['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'sekretaris']);

async function findInvite(token: string) {
  const invite = await prisma.inviteLink.findUnique({ where: { token } });
  if (!invite || !invite.isActive) return null;
  if (invite.expiresAt && invite.expiresAt < new Date()) return null;
  return invite;
}

router.post('/', requireAuth, async (req, res) => {
  if (!STAFF.has(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus yang dapat membuat link undangan.' });
    return;
  }
  const tenantId = req.user!.tenantId;
  let invite = await prisma.inviteLink.findFirst({
    where: { tenantId, isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  if (!invite) {
    invite = await prisma.inviteLink.create({
      data: {
        tenantId,
        token: randomBytes(18).toString('hex'),
        createdBy: req.user!.id,
        expiresAt: new Date(Date.now() + 180 * 24 * 3600 * 1000),
      },
    });
  }
  res.json({
    token: invite.token,
    path: `/undang/${invite.token}`,
    usedCount: invite.usedCount,
    expiresAt: invite.expiresAt,
  });
});

router.get('/:token', async (req, res) => {
  const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
  const invite = await findInvite(token);
  if (!invite) {
    res.status(404).json({ error: 'Link undangan tidak valid atau sudah kedaluwarsa.' });
    return;
  }
  const tenant = await prisma.tenant.findUnique({ where: { id: invite.tenantId } });
  if (!tenant || tenant.status !== 'active') {
    res.status(400).json({ error: 'Komunitas tidak aktif.' });
    return;
  }
  res.json({
    token: invite.token,
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      perumahan: tenant.perumahan,
      rt: tenant.rt,
      rw: tenant.rw,
      kelurahan: tenant.kelurahan,
      kecamatan: tenant.kecamatan,
      kota: tenant.kota,
      provinsi: tenant.provinsi,
    },
  });
});

router.post('/:token/register', async (req, res) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const invite = await findInvite(token);
    if (!invite) {
      res.status(404).json({ error: 'Link undangan tidak valid atau sudah kedaluwarsa.' });
      return;
    }
    const tenant = await prisma.tenant.findUnique({ where: { id: invite.tenantId } });
    if (!tenant || tenant.status !== 'active') {
      res.status(400).json({ error: 'Komunitas tidak aktif.' });
      return;
    }

    const body = req.body || {};
    const nama = String(body.nama || body.kepalaKeluarga || '').trim();
    const nik = String(body.nik || '').replace(/\D/g, '');
    if (!nama || !nik) {
      res.status(400).json({ error: 'Nama dan NIK wajib diisi.' });
      return;
    }

    const members = Array.isArray(body.members) && body.members.length
      ? body.members
      : [{
          nik,
          nama,
          peran: 'Kepala Keluarga',
          jenisKelamin: body.jenisKelamin || 'Laki-Laki',
          agama: body.agama || 'Islam',
          tempatLahir: body.tempatLahir || '',
          tanggalLahir: body.tanggalLahir || '',
          pendidikan: body.pendidikan || '',
          pekerjaan: body.pekerjaan || '',
          statusPerkawinan: body.statusPerkawinan || '',
          noWhatsapp: body.noWhatsapp || '',
          status: 'Aktif',
        }];

    const resident = await prisma.resident.create({
      data: {
        tenantId: tenant.id,
        noKK: body.noKK || '',
        statusKK: tenant.kelurahan || '',
        statusRumah: body.statusRumah || 'Milik Sendiri',
        alamat: body.alamat || tenant.perumahan || '',
        blok: body.blok || '',
        noRumah: body.noRumah || '',
        rt: body.rt || tenant.rt,
        rw: body.rw || tenant.rw,
        kelurahan: body.kelurahan || tenant.kelurahan,
        kecamatan: body.kecamatan || tenant.kecamatan,
        kota: body.kota || tenant.kota,
        provinsi: body.provinsi || tenant.provinsi,
        gang: body.gang || null,
        kepalaKeluarga: nama,
        nik,
        nama,
        tempatLahir: body.tempatLahir || '',
        tanggalLahir: body.tanggalLahir || '',
        pekerjaan: body.pekerjaan || '',
        jenisKelamin: body.jenisKelamin || '',
        noWhatsapp: body.noWhatsapp || '',
        email: body.email || '',
        status: REQUESTED_STATUS,
        members,
      },
    });

    const username = String(body.username || nik).trim();
    const password = String(body.password || nik.slice(-6) || 'warga123');
    const existingUser = await prisma.user.findFirst({
      where: { tenantId: tenant.id, username: { equals: username, mode: 'insensitive' } },
    });
    if (!existingUser) {
      await prisma.user.create({
        data: {
          tenantId: tenant.id,
          username,
          email: body.email || null,
          passwordHash: await hashPassword(password),
          role: 'warga',
          name: nama,
          residentId: resident.id,
          noKK: resident.noKK,
          allowedMenus: [],
        },
      });
    }

    await prisma.inviteLink.update({
      where: { id: invite.id },
      data: { usedCount: { increment: 1 } },
    });

    res.json({
      success: true,
      status: REQUESTED_STATUS,
      message: 'Pendaftaran terkirim. Menunggu persetujuan pengurus.',
    });
  } catch (error) {
    console.error('Invite register error', error);
    res.status(500).json({ error: 'Gagal mengirim pendaftaran.' });
  }
});

export default router;
