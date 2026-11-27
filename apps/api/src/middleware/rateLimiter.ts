import { rateLimit } from 'express-rate-limit';

// Standard rate limiter for all general API requests
export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 1000, // Limit each IP to 1000 requests per 15 minutes
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak permintaan dari IP ini. Silakan coba lagi beberapa saat lagi.' },
});

// Strict rate limiter for authentication endpoints (prevent brute-force attacks)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 15, // Limit each IP to 15 login attempts per 15 minutes
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login yang gagal. Silakan coba lagi setelah 15 menit.' },
});

// Strict rate limiter for new tenant registration
export const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 10, // Max 10 registrations per hour per IP
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Batas pendaftaran komunitas tercapai. Silakan coba lagi dalam 1 jam.' },
});

// Rate limiter for AI generation (prevent quota depletion)
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 25, // Max 25 AI generation calls per 15 minutes
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Batas penggunaan asisten AI tercapai. Silakan tunggu beberapa saat.' },
});

// Rate limiter for panic / emergency button
export const panicLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  limit: 10, // Max 10 signals per minute per IP
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Sinyal darurat sudah terkirim. Mohon tunggu tim keamanan merespons.' },
});

