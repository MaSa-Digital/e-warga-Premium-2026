import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/auth.js';
import { createCharge, addPeriod } from '../lib/payments.js';
import { registrationLimiter } from '../middleware/rateLimiter.js';

const router = Router();

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

router.post('/register', registrationLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const required = ['perumahan', 'ownerName', 'ownerEmail', 'ownerPhone', 'username', 'password', 'planId'];
    for (const field of required) {
      if (!body[field]) {
        res.status(400).json({ error: `Field ${field} wajib diisi.` });
        return;
      }
    }

    const plan = await prisma.plan.findUnique({ where: { id: String(body.planId) } });
    if (!plan || !plan.isActive) {
      res.status(400).json({ error: 'Paket langganan tidak valid.' });
      return;
    }

    const slug = slugify(body.slug || `${body.perumahan}-${body.rt}`);
    if (!slug) {
      res.status(400).json({ error: 'Kode RT tidak valid.' });
      return;
    }

    const slugTaken = await prisma.tenant.findUnique({ where: { slug } });
    if (slugTaken) {
      res.status(409).json({ error: 'Kode RT sudah dipakai. Gunakan kode lain.' });
      return;
    }

    const tenant = await prisma.tenant.create({
      data: {
        slug,
        name: body.name || body.perumahan || (body.rt && body.rw ? `RT ${body.rt} / RW ${body.rw}` : slug),
        perumahan: body.perumahan,
        rt: body.rt || '',
        rw: body.rw || '',
        kelurahan: body.kelurahan || '',
        kecamatan: body.kecamatan || '',
        kota: body.kota || '',
        provinsi: body.provinsi || '',
        ownerName: body.ownerName,
        ownerEmail: body.ownerEmail,
        ownerPhone: body.ownerPhone,
        status: plan.price === 0 ? 'active' : 'pending_payment',
        planId: plan.id,
        paidUntil: plan.price === 0 ? addPeriod(new Date(), plan.period) : null,
      },
    });

    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        username: body.username,
        email: body.ownerEmail,
        passwordHash: await hashPassword(body.password),
        role: 'admin',
        name: body.ownerName,
        allowedMenus: [],
      },
    });

    if (plan.price === 0) {
      res.json({ tenant, order: null, payment: null });
      return;
    }

    const appUrl = process.env.APP_PUBLIC_URL || 'http://localhost:3000';
    const apiUrl = process.env.API_PUBLIC_URL || 'http://localhost:4000';
    const order = await prisma.paymentOrder.create({
      data: {
        tenantId: tenant.id,
        planId: plan.id,
        provider: 'pending',
        amount: plan.price,
        status: 'pending',
        customerName: body.ownerName,
        customerEmail: body.ownerEmail,
        customerPhone: body.ownerPhone,
        expiredAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    });

    const charge = await createCharge({
      orderId: order.id,
      amount: plan.price,
      customerName: body.ownerName,
      customerEmail: body.ownerEmail,
      customerPhone: body.ownerPhone,
      description: `Langganan ${plan.name} - ${tenant.name}`,
      returnUrl: `${appUrl}/pembayaran/${order.id}`,
      callbackUrl: `${apiUrl}/api/payments/webhook`,
    });

    const updated = await prisma.paymentOrder.update({
      where: { id: order.id },
      data: {
        provider: charge.provider,
        paymentUrl: charge.paymentUrl,
        qrUrl: charge.qrUrl,
        vaNumber: charge.vaNumber,
        providerRef: charge.providerRef,
        providerPayload: charge.providerPayload as any,
      },
    });

    res.json({
      tenant: { id: tenant.id, slug: tenant.slug, name: tenant.name, status: tenant.status },
      order: updated,
      payment: charge,
    });
  } catch (error) {
    console.error('Tenant register error', error);
    res.status(500).json({ error: 'Gagal mendaftarkan RT. Silakan coba lagi.' });
  }
});

export default router;
