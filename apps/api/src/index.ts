import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cron from 'node-cron';
import authRoutes from './routes/auth.js';
import collectionRoutes from './routes/collections.js';
import settingsRoutes from './routes/settings.js';
import publicRoutes from './routes/public.js';
import tenantRoutes from './routes/tenants.js';
import paymentRoutes from './routes/payments.js';
import ocrRoutes from './routes/ocr.js';
import inviteRoutes from './routes/invites.js';
import residentRoutes from './routes/residents.js';
import aiRoutes from './routes/ai.js';
import duesRoutes from './routes/dues.js';
import panicRoutes from './routes/panic.js';
import superadminRoutes from './routes/superadmin.js';
import { runDuesGeneration } from './lib/duesGenerator.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';

// Security assertion for production environment
const isProd = process.env.NODE_ENV === 'production';
if (isProd) {
  const insecureSecrets = ['change-me', 'change-me-too', 'ewarga-dev-secret', ''];
  if (insecureSecrets.includes(process.env.JWT_SECRET || '')) {
    console.error('CRITICAL SECURITY ALERT: Insecure or default JWT_SECRET configured in production environment!');
  }
  if (insecureSecrets.includes(process.env.PLATFORM_JWT_SECRET || '')) {
    console.error('CRITICAL SECURITY ALERT: Insecure or default PLATFORM_JWT_SECRET configured in production environment!');
  }
}

const app = express();
const port = Number(process.env.PORT) || 4000;

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // REST API endpoints serve JSON; web assets served by web server
    crossOriginEmbedderPolicy: false,
  })
);

// General Rate Limiting
app.use(generalApiLimiter);

// Secure CORS Configuration
const corsOrigin = process.env.CORS_ORIGIN?.trim();
const allowedOrigins = corsOrigin && corsOrigin !== '*'
  ? corsOrigin.split(',').map((item) => item.trim())
  : null;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, server-to-server proxy, CLI)
      if (!origin) return callback(null, true);
      if (!allowedOrigins) {
        // Fallback for development: allow origin
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS policy'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'e-warga-api' });
});

app.use('/api/public', publicRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/residents', residentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/dues', duesRoutes);
app.use('/api/panic', panicRoutes);
app.use('/api', collectionRoutes);

// Runs once daily across every tenant, generating a bill for each active Master Iuran /
// Iuran per Rumah entry whose configured schedule (hari/tanggal/bulan) matches today. Safe to
// restart or overlap with a manual "Generate Sekarang" run — runDuesGeneration dedupes by
// (source, period, resident), so nothing gets billed twice for the same cycle.
cron.schedule('10 0 * * *', async () => {
  try {
    const result = await runDuesGeneration();
    console.log(`[dues-scheduler] ${result.created} tagihan dibuat, ${result.skipped} sudah ada sebelumnya.`);
  } catch (error) {
    console.error('[dues-scheduler] Gagal generate tagihan otomatis:', error);
  }
});

app.listen(port, () => {
  console.log(`E-Warga API running on http://localhost:${port}`);
});
