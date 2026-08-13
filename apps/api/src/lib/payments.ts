import { createHmac, createHash } from 'crypto';
import { prisma } from './prisma.js';

export function addPeriod(from: Date, period: string) {
  const next = new Date(from);
  if (period === 'monthly') next.setMonth(next.getMonth() + 1);
  else if (period === 'lifetime') next.setFullYear(next.getFullYear() + 100);
  else next.setFullYear(next.getFullYear() + 1);
  return next;
}

export type PaymentProvider = 'tripay' | 'midtrans' | 'xendit' | 'ipaymu' | 'doku';

export type GatewayConfig = {
  provider: PaymentProvider;
  isSandbox: boolean;
  credentials: Record<string, Record<string, string>>;
};

export type ChargeInput = {
  orderId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  description: string;
  returnUrl: string;
  callbackUrl: string;
};

export type ChargeResult = {
  paymentUrl?: string;
  qrUrl?: string;
  vaNumber?: string;
  providerRef?: string;
  providerPayload?: unknown;
  simulated: boolean;
};

const DEFAULT_CONFIG: GatewayConfig = {
  provider: 'midtrans',
  isSandbox: true,
  credentials: {
    midtrans: { serverKey: '', clientKey: '' },
    xendit: { secretKey: '' },
    tripay: { merchantCode: '', apiKey: '', privateKey: '' },
    ipaymu: { va: '', apiKey: '' },
    doku: { clientId: '', secretKey: '' },
  },
};

export async function getGatewayConfig(): Promise<GatewayConfig> {
  const row = await prisma.systemConfig.findUnique({ where: { key: 'payment_gateway' } });
  if (!row || typeof row.value !== 'object' || row.value === null) return DEFAULT_CONFIG;
  const value = row.value as Record<string, unknown>;
  return {
    provider: (value.provider as PaymentProvider) || 'midtrans',
    isSandbox: value.isSandbox !== false,
    credentials: {
      ...DEFAULT_CONFIG.credentials,
      ...((value.credentials as GatewayConfig['credentials']) || {}),
    },
  };
}

function creds(config: GatewayConfig, provider: PaymentProvider) {
  return config.credentials[provider] || {};
}

function hasKeys(values: Record<string, string>, keys: string[]) {
  return keys.every((key) => Boolean(values[key]?.trim()));
}

export async function createCharge(input: ChargeInput): Promise<ChargeResult & { provider: PaymentProvider; isSandbox: boolean }> {
  const config = await getGatewayConfig();
  const provider = config.provider;
  const c = creds(config, provider);

  try {
    if (provider === 'midtrans' && hasKeys(c, ['serverKey'])) {
      return { ...(await chargeMidtrans(config, c, input)), provider, isSandbox: config.isSandbox };
    }
    if (provider === 'xendit' && hasKeys(c, ['secretKey'])) {
      return { ...(await chargeXendit(config, c, input)), provider, isSandbox: config.isSandbox };
    }
    if (provider === 'tripay' && hasKeys(c, ['merchantCode', 'apiKey', 'privateKey'])) {
      return { ...(await chargeTripay(config, c, input)), provider, isSandbox: config.isSandbox };
    }
    if (provider === 'ipaymu' && hasKeys(c, ['va', 'apiKey'])) {
      return { ...(await chargeIpaymu(config, c, input)), provider, isSandbox: config.isSandbox };
    }
    if (provider === 'doku' && hasKeys(c, ['clientId', 'secretKey'])) {
      return { ...(await chargeDoku(config, c, input)), provider, isSandbox: config.isSandbox };
    }
  } catch (error) {
    console.error(`Payment charge via ${provider} failed, falling back to simulation`, error);
  }

  return {
    provider,
    isSandbox: true,
    simulated: true,
    paymentUrl: input.returnUrl,
    providerRef: `SIM-${input.orderId}`,
    providerPayload: { mode: 'simulation', reason: 'Gateway credentials belum diisi di system_config' },
  };
}

async function chargeMidtrans(config: GatewayConfig, c: Record<string, string>, input: ChargeInput): Promise<ChargeResult> {
  const base = config.isSandbox ? 'https://app.sandbox.midtrans.com' : 'https://app.midtrans.com';
  const auth = Buffer.from(`${c.serverKey}:`).toString('base64');
  const response = await fetch(`${base}/snap/v1/transactions`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transaction_details: { order_id: input.orderId, gross_amount: input.amount },
      customer_details: {
        first_name: input.customerName,
        email: input.customerEmail,
        phone: input.customerPhone,
      },
      item_details: [{ id: 'PLAN', price: input.amount, quantity: 1, name: input.description }],
      callbacks: { finish: input.returnUrl },
    }),
  });
  const data = (await response.json()) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!response.ok) throw new Error(data.error_messages?.join(', ') || 'Midtrans error');
  return { paymentUrl: data.redirect_url, providerRef: data.token, providerPayload: data, simulated: false };
}

async function chargeXendit(config: GatewayConfig, c: Record<string, string>, input: ChargeInput): Promise<ChargeResult> {
  const auth = Buffer.from(`${c.secretKey}:`).toString('base64');
  const response = await fetch('https://api.xendit.co/v2/invoices', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      external_id: input.orderId,
      amount: input.amount,
      payer_email: input.customerEmail,
      description: input.description,
      success_redirect_url: input.returnUrl,
      failure_redirect_url: input.returnUrl,
    }),
  });
  const data = (await response.json()) as { id?: string; invoice_url?: string; message?: string };
  if (!response.ok) throw new Error(data.message || 'Xendit error');
  return { paymentUrl: data.invoice_url, providerRef: data.id, providerPayload: data, simulated: false };
}

async function chargeTripay(config: GatewayConfig, c: Record<string, string>, input: ChargeInput): Promise<ChargeResult> {
  const base = config.isSandbox ? 'https://tripay.co.id/api-sandbox' : 'https://tripay.co.id/api';
  const signature = createHmac('sha256', c.privateKey)
    .update(`${c.merchantCode}${input.orderId}${input.amount}`)
    .digest('hex');
  const response = await fetch(`${base}/transaction/create`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method: 'QRIS',
      merchant_ref: input.orderId,
      amount: input.amount,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      order_items: [{ sku: 'PLAN', name: input.description, price: input.amount, quantity: 1 }],
      callback_url: input.callbackUrl,
      return_url: input.returnUrl,
      expired_time: Math.floor(Date.now() / 1000) + 24 * 3600,
      signature,
    }),
  });
  const data = (await response.json()) as { success?: boolean; message?: string; data?: { reference?: string; checkout_url?: string; qr_url?: string } };
  if (!data.success) throw new Error(data.message || 'Tripay error');
  return {
    paymentUrl: data.data?.checkout_url,
    qrUrl: data.data?.qr_url,
    providerRef: data.data?.reference,
    providerPayload: data,
    simulated: false,
  };
}

async function chargeIpaymu(config: GatewayConfig, c: Record<string, string>, input: ChargeInput): Promise<ChargeResult> {
  const base = config.isSandbox ? 'https://sandbox.ipaymu.com' : 'https://my.ipaymu.com';
  const payload = {
    name: input.customerName,
    phone: input.customerPhone,
    email: input.customerEmail,
    amount: input.amount,
    notifyUrl: input.callbackUrl,
    returnUrl: input.returnUrl,
    cancelUrl: input.returnUrl,
    referenceId: input.orderId,
    product: [input.description],
    qty: [1],
    price: [input.amount],
  };
  const body = JSON.stringify(payload);
  const hashedBody = createHash('sha256').update(body).digest('hex');
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac('sha256', c.apiKey)
    .update(`POST:${hashedBody}:${c.apiKey}`)
    .digest('hex');
  const response = await fetch(`${base}/api/v2/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      va: c.va,
      signature,
      timestamp,
    },
    body,
  });
  const data = (await response.json()) as { Status?: number; Data?: { Url?: string; SessionId?: string }; Message?: string };
  if (data.Status !== 200) throw new Error(data.Message || 'iPaymu error');
  return { paymentUrl: data.Data?.Url, providerRef: data.Data?.SessionId, providerPayload: data, simulated: false };
}

async function chargeDoku(config: GatewayConfig, c: Record<string, string>, input: ChargeInput): Promise<ChargeResult> {
  const base = config.isSandbox ? 'https://api-sandbox.doku.com' : 'https://api.doku.com';
  const requestId = input.orderId;
  const timestamp = new Date().toISOString();
  const digest = createHash('sha256')
    .update(
      JSON.stringify({
        order: { invoice_number: input.orderId, amount: input.amount },
      })
    )
    .digest('base64');
  const signatureComponent = `Client-Id:${c.clientId}\nRequest-Id:${requestId}\nRequest-Timestamp:${timestamp}\nRequest-Target:/checkout/v1/payment\nDigest:${digest}`;
  const signature = createHmac('sha256', c.secretKey).update(signatureComponent).digest('base64');
  const response = await fetch(`${base}/checkout/v1/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Client-Id': c.clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      Signature: `HMACSHA256=${signature}`,
    },
    body: JSON.stringify({
      order: { amount: input.amount, invoice_number: input.orderId, currency: 'IDR' },
      payment: { payment_due_date: 60 },
      customer: { name: input.customerName, email: input.customerEmail, phone: input.customerPhone },
    }),
  });
  const data = (await response.json()) as { response?: { payment?: { url?: string } }; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || 'DOKU error');
  return { paymentUrl: data.response?.payment?.url, providerRef: requestId, providerPayload: data, simulated: false };
}

export function isPaidNotification(provider: string, body: any): { orderId?: string; paid: boolean } {
  if (provider === 'midtrans') {
    const status = String(body.transaction_status || '');
    return { orderId: body.order_id, paid: status === 'settlement' || status === 'capture' };
  }
  if (provider === 'xendit') {
    return { orderId: body.external_id, paid: body.status === 'PAID' || body.status === 'SETTLED' };
  }
  if (provider === 'tripay') {
    return { orderId: body.merchant_ref, paid: String(body.status).toUpperCase() === 'PAID' };
  }
  if (provider === 'ipaymu') {
    return { orderId: body.referenceId || body.reference_id, paid: String(body.status).toLowerCase() === 'berhasil' || body.status === '1' };
  }
  if (provider === 'doku') {
    const invoice = body.order?.invoice_number;
    const status = body.transaction?.status;
    return { orderId: invoice, paid: String(status).toUpperCase() === 'SUCCESS' };
  }
  return { paid: false };
}
