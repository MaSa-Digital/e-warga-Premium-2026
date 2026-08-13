import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { createCharge, getGatewayConfig, isPaidNotification, addPeriod } from '../lib/payments.js';

const router = Router();

async function markPaid(orderId: string) {
  const order = await prisma.paymentOrder.findUnique({ where: { id: orderId } });
  if (!order || order.status === 'paid') return order;
  const plan = await prisma.plan.findUnique({ where: { id: order.planId } });
  const paidUntil = addPeriod(new Date(), plan?.period || 'yearly');
  await prisma.paymentOrder.update({
    where: { id: order.id },
    data: { status: 'paid', paidAt: new Date() },
  });
  await prisma.tenant.update({
    where: { id: order.tenantId },
    data: { status: 'active', paidUntil },
  });
  return prisma.paymentOrder.findUnique({ where: { id: orderId } });
}

function toClient(order: any) {
  if (!order) return order;
  const { providerPayload, ...rest } = order;
  return rest;
}

router.post('/webhook', async (req, res) => {
  try {
    const provider = (req.body?.provider as string) || 'midtrans';
    const result = isPaidNotification(provider, req.body);
    if (result.paid && result.orderId) {
      await markPaid(result.orderId);
    }
    res.json({ received: true });
  } catch (error) {
    console.error('Payment webhook error', error);
    res.status(500).json({ error: 'Webhook gagal diproses' });
  }
});

router.post('/webhook/:provider', async (req, res) => {
  try {
    const provider = Array.isArray(req.params.provider) ? req.params.provider[0] : req.params.provider;
    const result = isPaidNotification(provider, req.body);
    if (result.paid && result.orderId) {
      await markPaid(result.orderId);
    }
    res.json({ received: true });
  } catch (error) {
    console.error('Payment webhook error', error);
    res.status(500).json({ error: 'Webhook gagal diproses' });
  }
});

router.get('/:id', async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const order = await prisma.paymentOrder.findUnique({ where: { id } });
  if (!order) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  const tenant = await prisma.tenant.findUnique({ where: { id: order.tenantId } });
  const plan = await prisma.plan.findUnique({ where: { id: order.planId } });
  const gateway = await getGatewayConfig();
  res.json({
    order: toClient(order),
    tenant: tenant ? { slug: tenant.slug, name: tenant.name, status: tenant.status, perumahan: tenant.perumahan } : null,
    plan,
    gateway: { provider: gateway.provider, isSandbox: gateway.isSandbox },
  });
});

router.post('/:id/refresh', async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const order = await prisma.paymentOrder.findUnique({ where: { id } });
  if (!order) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  if (order.status === 'paid') {
    res.json({ order: toClient(order) });
    return;
  }
  const appUrl = process.env.APP_PUBLIC_URL || 'http://localhost:3000';
  const apiUrl = process.env.API_PUBLIC_URL || 'http://localhost:4000';
  const charge = await createCharge({
    orderId: order.id,
    amount: order.amount,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    description: `Pembayaran langganan ${order.id}`,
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
  res.json({ order: toClient(updated), payment: charge });
});

router.post('/:id/simulate', async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const gateway = await getGatewayConfig();
  if (!gateway.isSandbox) {
    res.status(403).json({ error: 'Simulasi hanya tersedia di mode sandbox.' });
    return;
  }
  const order = await markPaid(id);
  if (!order) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  res.json({ order: toClient(order) });
});

export default router;
