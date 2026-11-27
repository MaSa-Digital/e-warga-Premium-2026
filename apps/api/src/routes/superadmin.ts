import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { comparePassword, hashPassword } from '../lib/auth.js';
import { signPlatformToken } from '../lib/platformAuth.js';
import { requirePlatformAuth } from '../middleware/platformAuth.js';
import { logPlatformAction } from '../lib/platformAudit.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

function paginationOf(req: import('express').Request) {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize || '20'), 10) || 20));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const admin = await prisma.platformAdmin.findUnique({ where: { username: username.trim() } });
    if (!admin || !admin.isActive) {
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }

    const ok = await comparePassword(password, admin.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }

    await prisma.platformAdmin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    const token = signPlatformToken({ id: admin.id, username: admin.username, name: admin.name });
    await logPlatformAction({
      adminId: admin.id,
      adminUsername: admin.username,
      action: 'login',
      description: `${admin.username} login ke superadmin`,
    });

    res.json({
      token,
      admin: { id: admin.id, username: admin.username, name: admin.name, email: admin.email },
    });
  } catch (error) {
    console.error('Superadmin login error', error);
    res.status(500).json({ error: 'Terjadi kesalahan sistem.' });
  }
});

router.use(requirePlatformAuth);

router.get('/me', async (req, res) => {
  const admin = await prisma.platformAdmin.findUnique({ where: { id: req.platformAdmin!.id } });
  if (!admin || !admin.isActive) {
    res.status(401).json({ error: 'Akun tidak aktif.' });
    return;
  }
  res.json({ admin: { id: admin.id, username: admin.username, name: admin.name, email: admin.email } });
});

router.get('/tenants', async (req, res) => {
  try {
    const { page, pageSize, skip, take } = paginationOf(req);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { ownerEmail: { contains: search, mode: 'insensitive' } },
        { ownerName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [tenants, total, plans] = await Promise.all([
      prisma.tenant.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.tenant.count({ where }),
      prisma.plan.findMany(),
    ]);

    const planById = new Map(plans.map((p) => [p.id, p]));
    const items = tenants.map((tenant) => ({
      ...tenant,
      planCode: planById.get(tenant.planId)?.code || null,
      planName: planById.get(tenant.planId)?.name || null,
    }));

    res.json({ items, total, page, pageSize });
  } catch (error) {
    console.error('List tenants error', error);
    res.status(500).json({ error: 'Gagal memuat daftar tenant.' });
  }
});

router.get('/tenants/:id', async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({ where: { id: req.params.id } });
    if (!tenant) {
      res.status(404).json({ error: 'Tenant tidak ditemukan.' });
      return;
    }

    const [plan, orders, userCount, residentCount] = await Promise.all([
      tenant.planId ? prisma.plan.findUnique({ where: { id: tenant.planId } }) : null,
      prisma.paymentOrder.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.user.count({ where: { tenantId: tenant.id } }),
      prisma.resident.count({ where: { tenantId: tenant.id } }),
    ]);

    res.json({ tenant, plan, orders, userCount, residentCount });
  } catch (error) {
    console.error('Get tenant detail error', error);
    res.status(500).json({ error: 'Gagal memuat detail tenant.' });
  }
});

router.patch('/tenants/:id', async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({ where: { id: req.params.id } });
    if (!tenant) {
      res.status(404).json({ error: 'Tenant tidak ditemukan.' });
      return;
    }

    const { status, planId, paidUntil } = req.body as {
      status?: string;
      planId?: string;
      paidUntil?: string | null;
    };

    if (planId) {
      const plan = await prisma.plan.findUnique({ where: { id: planId } });
      if (!plan) {
        res.status(400).json({ error: 'Paket tidak ditemukan.' });
        return;
      }
    }

    const data: any = {};
    if (status !== undefined) data.status = status;
    if (planId !== undefined) data.planId = planId;
    if (paidUntil !== undefined) data.paidUntil = paidUntil ? new Date(paidUntil) : null;

    const updated = await prisma.tenant.update({ where: { id: tenant.id }, data });

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'tenant.update',
      targetType: 'tenant',
      targetId: tenant.id,
      description: `Update tenant ${tenant.name}`,
      metadata: { before: { status: tenant.status, planId: tenant.planId, paidUntil: tenant.paidUntil }, after: data },
    });

    res.json({ tenant: updated });
  } catch (error) {
    console.error('Update tenant error', error);
    res.status(500).json({ error: 'Gagal memperbarui tenant.' });
  }
});

router.get('/tenants/:id/activity-logs', async (req, res) => {
  try {
    const { page, pageSize, skip, take } = paginationOf(req);
    const where = { tenantId: req.params.id };
    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.activityLog.count({ where }),
    ]);
    res.json({ items, total, page, pageSize });
  } catch (error) {
    console.error('Get tenant activity logs error', error);
    res.status(500).json({ error: 'Gagal memuat log aktivitas tenant.' });
  }
});

router.get('/plans', async (_req, res) => {
  try {
    const plans = await prisma.plan.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ items: plans });
  } catch (error) {
    console.error('List plans error', error);
    res.status(500).json({ error: 'Gagal memuat daftar paket.' });
  }
});

router.post('/plans', async (req, res) => {
  try {
    const body = req.body as {
      code?: string;
      name?: string;
      description?: string;
      price?: number;
      period?: string;
      maxHouseholds?: number;
      features?: string[];
      menuKeys?: string[];
      isActive?: boolean;
      highlight?: boolean;
      sortOrder?: number;
    };

    if (!body.code || !body.name || body.price === undefined) {
      res.status(400).json({ error: 'Kode, nama, dan harga paket wajib diisi.' });
      return;
    }

    const existing = await prisma.plan.findUnique({ where: { code: body.code } });
    if (existing) {
      res.status(409).json({ error: 'Kode paket sudah digunakan.' });
      return;
    }

    const plan = await prisma.plan.create({
      data: {
        code: body.code,
        name: body.name,
        description: body.description || '',
        price: body.price,
        period: body.period || 'yearly',
        maxHouseholds: body.maxHouseholds ?? 200,
        features: body.features || [],
        menuKeys: body.menuKeys || [],
        isActive: body.isActive ?? true,
        highlight: body.highlight ?? false,
        sortOrder: body.sortOrder ?? 0,
      },
    });

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'plan.create',
      targetType: 'plan',
      targetId: plan.id,
      description: `Buat paket baru ${plan.name}`,
      metadata: { plan },
    });

    res.json({ plan });
  } catch (error) {
    console.error('Create plan error', error);
    res.status(500).json({ error: 'Gagal membuat paket.' });
  }
});

router.patch('/plans/:id', async (req, res) => {
  try {
    const existing = await prisma.plan.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Paket tidak ditemukan.' });
      return;
    }

    const body = req.body as Partial<{
      name: string;
      description: string;
      price: number;
      period: string;
      maxHouseholds: number;
      features: string[];
      menuKeys: string[];
      isActive: boolean;
      highlight: boolean;
      sortOrder: number;
    }>;

    const data: any = {};
    for (const key of [
      'name', 'description', 'price', 'period', 'maxHouseholds',
      'features', 'menuKeys', 'isActive', 'highlight', 'sortOrder',
    ] as const) {
      if (body[key] !== undefined) data[key] = body[key];
    }

    const updated = await prisma.plan.update({ where: { id: existing.id }, data });

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'plan.update',
      targetType: 'plan',
      targetId: existing.id,
      description: `Update paket ${existing.name}`,
      metadata: {
        menuKeysBefore: existing.menuKeys,
        menuKeysAfter: updated.menuKeys,
        before: existing,
        after: updated,
      },
    });

    res.json({ plan: updated });
  } catch (error) {
    console.error('Update plan error', error);
    res.status(500).json({ error: 'Gagal memperbarui paket.' });
  }
});

router.get('/audit-logs', async (req, res) => {
  try {
    const { page, pageSize, skip, take } = paginationOf(req);
    const action = String(req.query.action || '').trim();
    const targetType = String(req.query.targetType || '').trim();

    const where: any = {};
    if (action) where.action = action;
    if (targetType) where.targetType = targetType;

    const [items, total] = await Promise.all([
      prisma.platformAuditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.platformAuditLog.count({ where }),
    ]);

    res.json({ items, total, page, pageSize });
  } catch (error) {
    console.error('List audit logs error', error);
    res.status(500).json({ error: 'Gagal memuat audit log.' });
  }
});

router.get('/menu-permissions', async (_req, res) => {
  try {
    const items = await prisma.menuPermission.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ items });
  } catch (error) {
    console.error('List menu permissions error', error);
    res.status(500).json({ error: 'Gagal memuat katalog menu RBAC.' });
  }
});

// Registered before the `/menu-permissions/:key` route below so the literal "reorder" segment
// isn't swallowed by that route's `:key` wildcard.
router.patch('/menu-permissions/reorder', async (req, res) => {
  try {
    const { order } = req.body as { order?: string[] };
    if (!Array.isArray(order) || order.length === 0) {
      res.status(400).json({ error: 'Urutan tidak valid.' });
      return;
    }

    const existing = await prisma.menuPermission.findMany({ select: { key: true } });
    const existingKeys = new Set(existing.map((e) => e.key));
    if (order.length !== existing.length || !order.every((key) => existingKeys.has(key))) {
      res.status(400).json({ error: 'Urutan harus memuat seluruh menu RBAC yang ada, masing-masing sekali.' });
      return;
    }

    await Promise.all(order.map((key, index) => prisma.menuPermission.update({ where: { key }, data: { sortOrder: index } })));

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'menu_permission.reorder',
      targetType: 'menu_permission',
      description: 'Urutkan ulang katalog menu RBAC',
      metadata: { order },
    });

    const items = await prisma.menuPermission.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ items });
  } catch (error) {
    console.error('Reorder menu permissions error', error);
    res.status(500).json({ error: 'Gagal mengurutkan menu RBAC.' });
  }
});

// Category isn't a separate table — it's just a string repeated on every MenuPermission row in
// that group — so "renaming a category" means bulk-updating every row currently carrying the old
// name to the new one.
router.patch('/menu-categories/:name', async (req, res) => {
  try {
    const oldName = decodeURIComponent(req.params.name);
    const { name: newName } = req.body as { name?: string };
    const trimmed = (newName || '').trim();
    if (!trimmed) {
      res.status(400).json({ error: 'Nama kategori tidak boleh kosong.' });
      return;
    }

    const affected = await prisma.menuPermission.count({ where: { category: oldName } });
    if (affected === 0) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }

    if (trimmed !== oldName) {
      await prisma.menuPermission.updateMany({ where: { category: oldName }, data: { category: trimmed } });
    }

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'menu_category.rename',
      targetType: 'menu_category',
      targetId: oldName,
      description: `Ganti nama kategori "${oldName}" menjadi "${trimmed}"`,
      metadata: { oldName, newName: trimmed, affected },
    });

    const items = await prisma.menuPermission.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ items });
  } catch (error) {
    console.error('Rename menu category error', error);
    res.status(500).json({ error: 'Gagal mengganti nama kategori.' });
  }
});

router.patch('/menu-permissions/:key', async (req, res) => {
  try {
    const existing = await prisma.menuPermission.findUnique({ where: { key: req.params.key } });
    if (!existing) {
      res.status(404).json({ error: 'Menu RBAC tidak ditemukan.' });
      return;
    }

    const body = req.body as Partial<{ name: string; description: string; category: string; sortOrder: number }>;
    const data: any = {};
    for (const field of ['name', 'description', 'category', 'sortOrder'] as const) {
      if (body[field] !== undefined) data[field] = body[field];
    }

    const updated = await prisma.menuPermission.update({ where: { key: existing.key }, data });

    await logPlatformAction({
      adminId: req.platformAdmin!.id,
      adminUsername: req.platformAdmin!.username,
      action: 'menu_permission.update',
      targetType: 'menu_permission',
      targetId: existing.key,
      description: `Update menu RBAC ${existing.key}`,
      metadata: { before: existing, after: updated },
    });

    res.json({ item: updated });
  } catch (error) {
    console.error('Update menu permission error', error);
    res.status(500).json({ error: 'Gagal memperbarui menu RBAC.' });
  }
});

export default router;
