import { Router } from 'express';
import { requireAuth, tenantIdOf } from '../middleware/auth.js';
import { runDuesGeneration } from '../lib/duesGenerator.js';

const router = Router();

const CAN_GENERATE_ROLES = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'];

// Manual "Generate Sekarang" trigger — always runs with force=true so it produces a result
// immediately regardless of today's date, unlike the daily cron job which only bills
// templates/batches actually scheduled for today. createIfAbsent's per-period dedup means
// running this repeatedly (or alongside the cron job on the same day) never double-bills.
router.post('/generate', requireAuth, async (req, res) => {
  if (!req.user || !CAN_GENERATE_ROLES.includes(req.user.role)) {
    res.status(403).json({ error: 'Tidak punya izin untuk generate tagihan.' });
    return;
  }
  const tenantId = tenantIdOf(req);
  if (!tenantId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const result = await runDuesGeneration(tenantId, true);
    res.json(result);
  } catch (error) {
    console.error('Generate dues error', error);
    res.status(500).json({ error: 'Gagal generate tagihan.' });
  }
});

export default router;
