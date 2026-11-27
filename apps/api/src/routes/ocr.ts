import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/auth.js';
import { readIdentityDocument, type OcrDocType } from '../lib/ocr.js';

const router = Router();

async function canScan(req: { headers: { authorization?: string }; body?: any }): Promise<{ valid: boolean; tenantId?: string }> {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const user = verifyToken(header.slice(7));
      return { valid: true, tenantId: user.tenantId };
    } catch {
      return { valid: false };
    }
  }
  const token = String(req.body?.inviteToken || '').trim();
  if (!token) return { valid: false };
  const invite = await prisma.inviteLink.findUnique({ where: { token } });
  if (!invite || !invite.isActive) return { valid: false };
  if (invite.expiresAt && invite.expiresAt < new Date()) return { valid: false };
  return { valid: true, tenantId: invite.tenantId };
}

router.post('/identity', async (req, res) => {
  try {
    const scanInfo = await canScan(req);
    if (!scanInfo.valid) {
      res.status(401).json({ error: 'Login atau link undangan valid diperlukan untuk scan dokumen.' });
      return;
    }

    const type = String(req.body?.type || '').toLowerCase() as OcrDocType;
    const imageBase64 = String(req.body?.imageBase64 || '').replace(/^data:[^;]+;base64,/, '');
    const mimeType = String(req.body?.mimeType || 'image/jpeg');

    if (type !== 'ktp' && type !== 'kk') {
      res.status(400).json({ error: 'Pilih jenis dokumen KTP atau KK.' });
      return;
    }
    if (!imageBase64 || imageBase64.length < 100) {
      res.status(400).json({ error: 'Gambar dokumen wajib diunggah.' });
      return;
    }
    if (imageBase64.length > 8_000_000) {
      res.status(400).json({ error: 'Gambar terlalu besar. Kompres atau foto ulang.' });
      return;
    }

    const result = await readIdentityDocument({ type, mimeType, imageBase64, tenantId: scanInfo.tenantId });
    res.json({ result });
  } catch (error: any) {
    console.error('OCR error', error);
    res.status(500).json({ error: error?.message || 'Gagal membaca dokumen.' });
  }
});

export default router;
