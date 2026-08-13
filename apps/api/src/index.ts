import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import collectionRoutes from './routes/collections.js';
import settingsRoutes from './routes/settings.js';
import publicRoutes from './routes/public.js';
import tenantRoutes from './routes/tenants.js';
import paymentRoutes from './routes/payments.js';

const app = express();
const port = Number(process.env.PORT) || 4000;

const corsOrigin = process.env.CORS_ORIGIN?.trim();
app.use(
  cors({
    origin: !corsOrigin || corsOrigin === '*'
      ? true
      : corsOrigin.split(',').map((item) => item.trim()),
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
app.use('/api/settings', settingsRoutes);
app.use('/api', collectionRoutes);

app.listen(port, () => {
  console.log(`E-Warga API running on http://localhost:${port}`);
});
