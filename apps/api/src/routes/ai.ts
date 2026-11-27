import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, tenantIdOf } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();
const AUTHORIZED_ROLES = new Set(['admin', 'sekretaris', 'humas', 'petugas', 'staff']);

router.use(requireAuth);

router.post('/generate-announcement', aiLimiter, async (req, res) => {
  if (!AUTHORIZED_ROLES.has(req.user?.role || '')) {
    res.status(403).json({ error: 'Hanya pengurus RT yang berwenang membuat pengumuman dengan AI.' });
    return;
  }

  const tenantId = tenantIdOf(req);
  if (!tenantId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const topic = String(req.body?.topic || '').trim();
    if (!topic) {
      res.status(400).json({ error: 'Topik pengumuman wajib diisi.' });
      return;
    }

    let apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    let selectedModel = 'gemini-2.5-flash';

    const aiConfig = await prisma.aiConfig.findUnique({ where: { tenantId } });
    if (aiConfig) {
      if (aiConfig.isEnabled === false) {
        res.status(400).json({ error: 'Fitur AI dinonaktifkan di Pengaturan Admin.' });
        return;
      }
      if (aiConfig.apiKey) {
        apiKey = aiConfig.apiKey;
      }
      if (aiConfig.model) {
        selectedModel = aiConfig.model;
      }
    }

    if (!apiKey) {
      res.status(400).json({ error: 'Gemini API Key belum dikonfigurasi di Pengaturan Admin atau server env.' });
      return;
    }

    const candidateModels = Array.from(new Set([selectedModel, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-3-flash-preview']));
    const promptText = `Buatkan pengumuman resmi dan sopan untuk warga lingkungan RT tentang: ${topic}. Gunakan gaya bahasa Indonesia yang ramah namun berwibawa. Sertakan salam pembuka dan penutup.`;

    let lastError = 'Gagal membuat pengumuman secara otomatis.';

    for (const model of candidateModels) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
          }),
        }
      );

      const body = (await response.json()) as any;
      if (!response.ok) {
        lastError = body?.error?.message || lastError;
        continue;
      }

      const generatedText = body?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '';
      if (generatedText) {
        res.json({ text: generatedText });
        return;
      }
    }

    res.status(500).json({ error: lastError });
  } catch (error: any) {
    console.error('Generate announcement error', error);
    res.status(500).json({ error: error?.message || 'Terjadi kesalahan saat menghubungi asisten AI.' });
  }
});

export default router;
