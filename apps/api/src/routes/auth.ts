import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  comparePassword,
  hashPassword,
  signToken,
  toPublicUser,
} from '../lib/auth.js';
import { isPendingResident } from '../lib/residentStatus.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

function normalizePhone(phone: string): string {
  let cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
  if (!cleaned.startsWith('62') && cleaned.length > 0) cleaned = '62' + cleaned;
  return cleaned;
}

async function resolveTenant(slug?: string) {
  const code = (slug || '').trim().toLowerCase();
  if (!code) return null;
  return prisma.tenant.findUnique({ where: { slug: code } });
}

async function findUserByCredentials(tenantId: string, username: string, password: string) {
  const users = await prisma.user.findMany({ where: { tenantId } });
  const uname = username.trim().toLowerCase();

  for (const user of users) {
    if (user.username.trim().toLowerCase() === uname) {
      const ok = await comparePassword(password, user.passwordHash);
      if (ok) return user;
    }
  }

  const residents = await prisma.resident.findMany({ where: { tenantId } });
  const residentByNik = residents.find((r) => r.nik === username.trim());
  if (residentByNik?.nik && password === residentByNik.nik.slice(-6)) {
    let user = users.find((u) => u.residentId === residentByNik.id || u.username === residentByNik.nik);
    if (!user) {
      user = await prisma.user.create({
        data: {
          tenantId,
          username: residentByNik.nik,
          passwordHash: await hashPassword(password),
          role: 'warga',
          name: residentByNik.kepalaKeluarga,
          residentId: residentByNik.id,
          noKK: residentByNik.noKK,
          allowedMenus: [],
        },
      });
    }
    return user;
  }

  // Insecure legacy login (username === password matching block/house number)
  // is strictly disabled in production to prevent account hijacking.
  if (username === password && process.env.ALLOW_INSECURE_LEGACY_LOGIN === 'true') {
    const formatted = username.replace(/\s+/g, '').toLowerCase();
    const resident = residents.find((r) => {
      const blokNo = `${r.blok || ''}${r.noRumah || ''}`.replace(/\s+/g, '').toLowerCase();
      return blokNo === formatted && blokNo.length > 0;
    });
    if (resident) {
      let user = users.find((u) => u.username.replace(/\s+/g, '').toLowerCase() === formatted);
      if (!user) {
        user = await prisma.user.create({
          data: {
            tenantId,
            username,
            passwordHash: await hashPassword(username),
            role: 'warga',
            name: resident.kepalaKeluarga,
            residentId: resident.id,
            noKK: resident.noKK,
            allowedMenus: [],
          },
        });
      } else {
        const ok = await comparePassword(password, user.passwordHash);
        if (!ok) return null;
      }
      return user;
    }
  }

  return null;
}

router.get('/tenant/:slug', async (req, res) => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const tenant = await resolveTenant(slug);
  if (!tenant) {
    res.status(404).json({ error: 'Kode komunitas tidak ditemukan.' });
    return;
  }
  res.json({
    slug: tenant.slug,
    name: tenant.name,
    perumahan: tenant.perumahan,
    rt: tenant.rt,
    rw: tenant.rw,
    status: tenant.status,
  });
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { slug, username, password } = req.body as { slug?: string; username?: string; password?: string };
    if (!slug || !username || !password) {
      res.status(400).json({ error: 'Kode komunitas, username, dan password wajib diisi.' });
      return;
    }

    const tenant = await resolveTenant(slug);
    if (!tenant) {
      res.status(404).json({ error: 'Kode komunitas tidak ditemukan.' });
      return;
    }
    if (tenant.status === 'pending_payment') {
      res.status(403).json({ error: 'Komunitas belum aktif. Selesaikan pembayaran terlebih dahulu.' });
      return;
    }
    if (tenant.status === 'suspended' || tenant.status === 'expired') {
      res.status(403).json({ error: 'Langganan komunitas ini sedang tidak aktif. Hubungi admin platform.' });
      return;
    }

    const user = await findUserByCredentials(tenant.id, username, password);
    if (!user) {
      res.status(401).json({ error: 'Username atau Password salah.' });
      return;
    }

    if (user.role === 'warga' && user.residentId) {
      const resident = await prisma.resident.findUnique({ where: { id: user.residentId } });
      if (isPendingResident(resident?.status)) {
        res.status(403).json({ error: 'Akun Anda sedang menunggu verifikasi dari Admin.' });
        return;
      }
    }

    const plan = tenant.planId ? await prisma.plan.findUnique({ where: { id: tenant.planId } }) : null;
    const publicUser = toPublicUser(user, tenant, plan);
    const token = signToken(publicUser);
    res.json({
      token,
      user: publicUser,
      tenant: {
        slug: tenant.slug,
        name: tenant.name,
        perumahan: tenant.perumahan,
        rt: tenant.rt,
        rw: tenant.rw,
        latitude: tenant.latitude,
        longitude: tenant.longitude,
        planId: tenant.planId,
        planCode: plan?.code || 'starter',
        planName: plan?.name || 'Starter',
        menuKeys: Array.isArray(plan?.menuKeys) ? plan!.menuKeys : [],
      },
    });
  } catch (error) {
    console.error('Login error', error);
    res.status(500).json({ error: 'Terjadi kesalahan sistem.' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { slug, userData, residentData } = req.body as {
      slug?: string;
      userData: { username: string; password: string };
      residentData: Record<string, any>;
    };

    if (!slug || !userData?.username || !userData?.password) {
      res.status(400).json({ error: 'Kode komunitas, username, dan password wajib diisi.' });
      return;
    }

    const tenant = await resolveTenant(slug);
    if (!tenant || tenant.status !== 'active') {
      res.status(400).json({ error: 'Tenant tidak aktif.' });
      return;
    }

    const existing = await prisma.user.findFirst({
      where: { tenantId: tenant.id, username: { equals: userData.username, mode: 'insensitive' } },
    });
    if (existing) {
      res.status(409).json({ error: 'Username sudah digunakan.' });
      return;
    }

    const residents = await prisma.resident.findMany({ where: { tenantId: tenant.id } });
    const existingResident = residents.find((r) => r.nik === residentData.nik);

    let residentId = '';
    let noKK = residentData.noKK as string;

    if (existingResident) {
      residentId = existingResident.id;
      noKK = existingResident.noKK;
    } else {
      const created = await prisma.resident.create({
        data: {
          tenantId: tenant.id,
          noKK: residentData.noKK || '',
          statusKK: residentData.statusKK || '',
          statusRumah: residentData.statusRumah || '',
          alamat: residentData.alamat || '',
          blok: residentData.blok || '',
          noRumah: residentData.noRumah || '',
          rt: tenant.rt,
          rw: tenant.rw,
          kelurahan: residentData.kelurahan || tenant.kelurahan,
          kecamatan: residentData.kecamatan || tenant.kecamatan,
          kota: residentData.kota || tenant.kota,
          provinsi: residentData.provinsi || tenant.provinsi,
          gang: residentData.gang || null,
          kepalaKeluarga: residentData.name || residentData.kepalaKeluarga || '',
          nik: residentData.nik || '',
          nama: residentData.name || '',
          noWhatsapp: residentData.noWhatsapp || '',
          status: 'requested',
          members: [
            {
              nik: residentData.nik,
              nama: residentData.name,
              peran: 'Kepala Keluarga',
              jenisKelamin: residentData.jenisKelamin || 'Laki-Laki',
              agama: '',
              tempatLahir: '',
              tanggalLahir: '',
              pendidikan: '',
              pekerjaan: '',
              statusPerkawinan: '',
              noWhatsapp: residentData.noWhatsapp,
              status: 'Aktif',
            },
          ],
        },
      });
      residentId = created.id;
    }

    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        username: userData.username,
        passwordHash: await hashPassword(userData.password),
        role: 'warga',
        name: residentData.name,
        residentId,
        noKK,
        allowedMenus: [],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Register error', error);
    res.status(500).json({ error: 'Gagal melakukan pendaftaran. Silakan coba lagi.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

router.post('/verify-admin', requireAuth, async (req, res) => {
  try {
    const { password } = req.body as { password?: string };
    if (!password) {
      res.status(400).json({ valid: false });
      return;
    }
    const admin = await prisma.user.findFirst({ where: { role: 'admin', tenantId: req.user!.tenantId } });
    if (!admin) {
      res.json({ valid: false });
      return;
    }
    const valid = await comparePassword(password, admin.passwordHash);
    res.json({ valid });
  } catch (error) {
    console.error('Verify admin error', error);
    res.status(500).json({ valid: false });
  }
});

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body as { oldPassword?: string; newPassword?: string };
    if (!oldPassword || !newPassword) {
      res.status(400).json({ error: 'Password lama dan baru wajib diisi.' });
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || user.tenantId !== req.user!.tenantId) {
      res.status(404).json({ error: 'User tidak ditemukan' });
      return;
    }
    const ok = await comparePassword(oldPassword, user.passwordHash);
    if (!ok) {
      res.status(400).json({ error: 'Password lama salah' });
      return;
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(newPassword) },
    });
    res.json({ success: true });
  } catch (error) {
    console.error('Change password error', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengubah password' });
  }
});

router.post('/otp/lookup', async (req, res) => {
  try {
    const { slug, phone } = req.body as { slug?: string; phone?: string };
    if (!slug || !phone) {
      res.status(400).json({ error: 'Kode komunitas dan nomor WhatsApp wajib diisi.' });
      return;
    }
    const tenant = await resolveTenant(slug);
    if (!tenant) {
      res.status(404).json({ error: 'Kode komunitas tidak ditemukan.' });
      return;
    }
    const normalized = normalizePhone(phone);
    const residents = await prisma.resident.findMany({ where: { tenantId: tenant.id } });
    const resident = residents.find((r) => normalizePhone(r.noWhatsapp || '') === normalized && normalized.length > 0);
    if (!resident) {
      res.status(404).json({ error: 'Nomor WhatsApp tidak terdaftar sebagai warga.' });
      return;
    }
    res.json({ resident });
  } catch (error) {
    console.error('OTP lookup error', error);
    res.status(500).json({ error: 'Terjadi kesalahan sistem.' });
  }
});

router.post('/otp/complete', async (req, res) => {
  try {
    const { slug, phone } = req.body as { slug?: string; phone?: string };
    if (!slug || !phone) {
      res.status(400).json({ error: 'Kode komunitas dan nomor WhatsApp wajib diisi.' });
      return;
    }
    const tenant = await resolveTenant(slug);
    if (!tenant || tenant.status !== 'active') {
      res.status(400).json({ error: 'Tenant tidak aktif.' });
      return;
    }
    const normalized = normalizePhone(phone);
    const residents = await prisma.resident.findMany({ where: { tenantId: tenant.id } });
    const resident = residents.find((r) => normalizePhone(r.noWhatsapp || '') === normalized);
    if (!resident) {
      res.status(404).json({ error: 'Data warga tidak ditemukan.' });
      return;
    }
    if (isPendingResident(resident.status) || resident.status === 'rejected') {
      res.status(403).json({ error: resident.status === 'rejected' ? 'Pendaftaran Anda ditolak. Hubungi pengurus.' : 'Akun Anda sedang menunggu verifikasi dari Admin.' });
      return;
    }

    const formattedUsername = `${resident.blok || ''}${resident.noRumah || ''}`.replace(/\s+/g, '').toLowerCase();
    let user = await prisma.user.findFirst({
      where: { tenantId: tenant.id, username: { equals: formattedUsername, mode: 'insensitive' } },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          tenantId: tenant.id,
          username: formattedUsername,
          passwordHash: await hashPassword(formattedUsername),
          role: 'warga',
          name: resident.kepalaKeluarga,
          residentId: resident.id,
          noKK: resident.noKK,
          allowedMenus: [],
        },
      });
    }

    const plan = tenant.planId ? await prisma.plan.findUnique({ where: { id: tenant.planId } }) : null;
    const publicUser = toPublicUser(user, tenant, plan);
    const token = signToken(publicUser);
    res.json({
      token,
      user: publicUser,
      tenant: {
        slug: tenant.slug,
        name: tenant.name,
        perumahan: tenant.perumahan,
        rt: tenant.rt,
        rw: tenant.rw,
        latitude: tenant.latitude,
        longitude: tenant.longitude,
        planId: tenant.planId,
        planCode: plan?.code || 'starter',
        planName: plan?.name || 'Starter',
        menuKeys: Array.isArray(plan?.menuKeys) ? plan!.menuKeys : [],
      },
    });
  } catch (error) {
    console.error('OTP complete error', error);
    res.status(500).json({ error: 'Terjadi kesalahan sistem.' });
  }
});

export default router;
