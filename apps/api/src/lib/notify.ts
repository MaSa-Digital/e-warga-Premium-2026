import { prisma } from './prisma.js';

function normalizePhone(phone: string) {
  let cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
  if (!cleaned.startsWith('62') && cleaned.length > 0) cleaned = '62' + cleaned;
  return cleaned;
}

async function sendWhatsApp(tenantId: string, phone: string, name: string, message: string) {
  const to = normalizePhone(phone);
  if (!to) return { sent: false, reason: 'Nomor WhatsApp kosong' };
  const config = await prisma.waConfig.findFirst({ where: { tenantId } });
  if (!config?.apiKey) return { sent: false, reason: 'WA Gateway belum dikonfigurasi' };

  let success = false;
  let errorMsg = '';
  try {
    if (config.provider === 'Wablas') {
      const response = await fetch('https://api.wablas.com/api/send-message', {
        method: 'POST',
        headers: { Authorization: config.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: to, message }),
      });
      const data = (await response.json()) as { status?: string; message?: string };
      success = data.status === 'success';
      errorMsg = data.message || '';
    } else {
      const response = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: { Authorization: config.apiKey },
        body: new URLSearchParams({ target: to, message, countryCode: '62' }),
      });
      const data = (await response.json()) as { status?: boolean; reason?: string };
      success = data.status === true;
      errorMsg = data.reason || '';
    }
  } catch (error: any) {
    errorMsg = error?.message || 'Gagal kirim WA';
  }

  await prisma.waLog.create({
    data: {
      tenantId,
      recipientNumber: to,
      recipientName: name,
      message,
      status: success ? 'Sent' : 'Failed',
      timestamp: new Date().toISOString(),
      type: 'Manual',
      error: errorMsg || null,
    },
  });

  return { sent: success, reason: success ? '' : errorMsg || 'Gagal kirim WA' };
}

async function sendEmail(to: string, subject: string, text: string) {
  const email = (to || '').trim();
  if (!email) return { sent: false, reason: 'Email kosong' };

  const row = await prisma.systemConfig.findUnique({ where: { key: 'email' } });
  const cfg = {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@ewarga.id',
    ...(typeof row?.value === 'object' && row.value ? (row.value as Record<string, string>) : {}),
  };

  if (!cfg.host || !cfg.user || !cfg.pass) {
    console.log(`[email skipped] to=${email} subject=${subject}\n${text}`);
    return { sent: false, reason: 'SMTP belum dikonfigurasi' };
  }

  try {
    const nodemailer = await import('nodemailer') as any;
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: Number(cfg.port || 587),
      secure: Number(cfg.port) === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transporter.sendMail({ from: cfg.from, to: email, subject, text });
    return { sent: true, reason: '' };
  } catch (error: any) {
    console.error('Email send error', error);
    return { sent: false, reason: error?.message || 'Gagal kirim email' };
  }
}

export async function notifyPanicAlert(input: {
  tenantId: string;
  tenantName: string;
  userName: string;
  address?: string;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const mapsLink =
    input.latitude != null && input.longitude != null
      ? `https://www.google.com/maps?q=${input.latitude},${input.longitude}`
      : 'Lokasi GPS tidak tersedia';
  const text =
    `🚨 SINYAL DARURAT\n\n` +
    `Nama: ${input.userName}\n` +
    (input.address ? `Alamat: ${input.address}\n` : '') +
    (input.phone ? `HP: ${input.phone}\n` : '') +
    `Posisi: ${mapsLink}\n` +
    `Waktu: ${new Date().toLocaleString('id-ID')}\n` +
    `Komunitas: ${input.tenantName}\n\n` +
    `Segera cek halaman monitoring Darurat di E-Warga.`;

  const guards = await prisma.securityGuard.findMany({
    where: { tenantId: input.tenantId },
    select: { name: true, whatsapp: true },
  });

  const results = [];
  const seen = new Set<string>();
  for (const guard of guards) {
    const phone = normalizePhone(guard.whatsapp || '');
    if (!phone || seen.has(phone)) continue;
    seen.add(phone);
    results.push(await sendWhatsApp(input.tenantId, phone, guard.name, text));
  }
  return { notified: results.filter((r) => r.sent).length, results };
}

export async function notifyResidentDecision(input: {
  tenantId: string;
  tenantName: string;
  name: string;
  phone?: string;
  email?: string;
  approved: boolean;
}) {
  const decision = input.approved ? 'disetujui' : 'ditolak';
  const subject = `Pendaftaran warga ${decision}`;
  const text = input.approved
    ? `Halo ${input.name},\n\nPendaftaran Anda di ${input.tenantName} telah DISETUJUI. Silakan masuk ke aplikasi E-Warga dengan akun Anda.\n\nTerima kasih.`
    : `Halo ${input.name},\n\nMohon maaf, pendaftaran Anda di ${input.tenantName} DITOLAK. Hubungi pengurus komunitas untuk informasi lebih lanjut.\n\nTerima kasih.`;

  const wa = await sendWhatsApp(input.tenantId, input.phone || '', input.name, text);
  const mail = await sendEmail(input.email || '', subject, text);
  return { whatsapp: wa, email: mail };
}
