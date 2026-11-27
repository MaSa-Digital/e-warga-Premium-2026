export type PlanCode = 'starter' | 'premium' | 'bisnis';

export type UserRole = 'admin' | 'petugas' | 'staff' | 'bendahara' | 'sekertaris' | 'satpam' | 'warga';

export interface PermissionDefinition {
  key: string;
  name: string;
  category: string;
  description: string;
  minPlan: PlanCode;
  defaultRoles: UserRole[];
}

export const PLAN_RANKS: Record<PlanCode, number> = {
  starter: 1,
  premium: 2,
  bisnis: 3,
};

export const PLAN_NAMES: Record<PlanCode, string> = {
  starter: 'Paket Starter',
  premium: 'Paket Premium',
  bisnis: 'Paket Bisnis',
};

export const ALL_ROLES: UserRole[] = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam', 'warga'];

export const PERMISSION_REGISTRY: Record<string, PermissionDefinition> = {
  dashboard: {
    key: 'dashboard',
    name: 'Dashboard Utama',
    category: 'Dashboard',
    description: 'Ringkasan aktivitas & statistik RT',
    minPlan: 'starter',
    defaultRoles: ALL_ROLES,
  },
  warga: {
    key: 'warga',
    name: 'Data Warga & KK',
    category: 'Kewargaan',
    description: 'Melihat & mengelola data warga',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  warga_dashboard: {
    key: 'warga_dashboard',
    name: 'Dashboard Warga',
    category: 'Kewargaan',
    description: 'Ringkasan statistik & komposisi data warga',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  warga_self_registrasi: {
    key: 'warga_self_registrasi',
    name: 'Self Registration Warga',
    category: 'Kewargaan',
    description: 'Link undangan pendaftaran mandiri & verifikasi warga baru',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas'],
  },
  warga_pindah: {
    key: 'warga_pindah',
    name: 'Warga Pindah',
    category: 'Kewargaan',
    description: 'Daftar warga yang berstatus pindah domisili',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  warga_meninggal: {
    key: 'warga_meninggal',
    name: 'Warga Meninggal',
    category: 'Kewargaan',
    description: 'Daftar warga yang berstatus meninggal dunia',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  warga_janda_duda: {
    key: 'warga_janda_duda',
    name: 'Janda & Duda',
    category: 'Kewargaan',
    description: 'Daftar warga dengan status janda, duda, atau cerai',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  denah: {
    key: 'denah',
    name: 'Peta Leaflet Warga',
    category: 'Kewargaan',
    description: 'Peta interaktif rumah warga berbasis Leaflet',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  denah_matriks: {
    key: 'denah_matriks',
    name: 'Denah Matriks Warga',
    category: 'Kewargaan',
    description: 'Denah rumah warga tampilan grid/matriks (versi lama)',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  mudik: {
    key: 'mudik',
    name: 'Data Mudik Warga',
    category: 'Keamanan & Ketertiban',
    description: 'Pencatatan status mudik & laporan rumah kosong',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  mudik_peta: {
    key: 'mudik_peta',
    name: 'Peta Mudik Warga',
    category: 'Keamanan & Ketertiban',
    description: 'Peta lokasi & sebaran rumah warga yang sedang mudik',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  satpam: {
    key: 'satpam',
    name: 'Satpam & Jadwal Jaga',
    category: 'Keamanan & Ketertiban',
    description: 'Jadwal ronda & tugas satpam',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'],
  },
  tamu: {
    key: 'tamu',
    name: 'Buku Tamu Digital',
    category: 'Keamanan & Ketertiban',
    description: 'Pencatatan tamu & pengunjung RT',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam', 'warga'],
  },
  paket: {
    key: 'paket',
    name: 'Penerimaan Paket Kurir',
    category: 'Keamanan & Ketertiban',
    description: 'Notifikasi & serah terima paket kurir',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam', 'warga'],
  },
  panic: {
    key: 'panic',
    name: 'Tombol Panic / Darurat',
    category: 'Keamanan & Ketertiban',
    description: 'Sistem peringatan darurat real-time',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'],
  },
  iuran: {
    key: 'iuran',
    name: 'Iuran Warga',
    category: 'Keuangan RT',
    description: 'Pembayaran & histori iuran bulanan',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  iuran_master: {
    key: 'iuran_master',
    name: 'Master Iuran',
    category: 'Keuangan RT',
    description: 'Pengaturan jenis & template tagihan iuran',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  iuran_rumah: {
    key: 'iuran_rumah',
    name: 'Iuran per Rumah',
    category: 'Keuangan RT',
    description: 'Tagihan iuran custom per rumah/kavling',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  kas_rt: {
    key: 'kas_rt',
    name: 'Kas RT (Pemasukan/Pengeluaran)',
    category: 'Keuangan RT',
    description: 'Pencatatan arus kas utama RT',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  kas_gang: {
    key: 'kas_gang',
    name: 'Kas Gang / Lorong',
    category: 'Keuangan RT',
    description: 'Pengelolaan kas terpisah tiap gang',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  dana_sosial: {
    key: 'dana_sosial',
    name: 'Dana Sosial',
    category: 'Keuangan RT',
    description: 'Penyaluran bantuan & kas duka/sosial',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  bank_sampah: {
    key: 'bank_sampah',
    name: 'Bank Sampah Warga',
    category: 'Lingkungan & Aset',
    description: 'Setoran sampah & perhitungan saldo warga',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  sampah: {
    key: 'sampah',
    name: 'Jadwal Sampah',
    category: 'Lingkungan & Aset',
    description: 'Jadwal pengambilan & kebersihan',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  aset: {
    key: 'aset',
    name: 'Aset RT & Peminjaman',
    category: 'Lingkungan & Aset',
    description: 'Inventaris inventarisasi barang & peminjaman',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  pengumuman: {
    key: 'pengumuman',
    name: 'Pengumuman RT',
    category: 'Pusat Informasi & Layanan',
    description: 'Publikasi pengumuman & berita RT',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  kegiatan: {
    key: 'kegiatan',
    name: 'Jadwal Kegiatan Warga',
    category: 'Pusat Informasi & Layanan',
    description: 'Kerja bakti, arisan, & agenda RT',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  saran: {
    key: 'saran',
    name: 'Kotak Saran & Aspirasi',
    category: 'Pusat Informasi & Layanan',
    description: 'Aspirasi & keluhan dari warga',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  surat: {
    key: 'surat',
    name: 'Permohonan Surat Warga',
    category: 'Persuratan Digital',
    description: 'Pengajuan surat pengantar KTP/KK/Domisili',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  surat_riwayat: {
    key: 'surat_riwayat',
    name: 'Riwayat Surat',
    category: 'Persuratan Digital',
    description: 'Riwayat & status permohonan surat warga',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  surat_persetujuan: {
    key: 'surat_persetujuan',
    name: 'Persetujuan Surat',
    category: 'Persuratan Digital',
    description: 'Verifikasi, setujui, atau tolak permohonan surat warga',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  surat_konfigurasi: {
    key: 'surat_konfigurasi',
    name: 'Konfigurasi Surat',
    category: 'Persuratan Digital',
    description: 'Isi data & jenis surat saat staff membuatkan surat untuk warga',
    minPlan: 'premium',
    defaultRoles: ['admin'],
  },
  surat_pratinjau: {
    key: 'surat_pratinjau',
    name: 'Pratinjau Surat (A4)',
    category: 'Persuratan Digital',
    description: 'Pratinjau & cetak surat pengantar format A4',
    minPlan: 'premium',
    defaultRoles: ['admin'],
  },
  surat_template: {
    key: 'surat_template',
    name: 'Template Surat',
    category: 'Persuratan Digital',
    description: 'Kelola & rancang template surat pengantar',
    minPlan: 'premium',
    defaultRoles: ['admin'],
  },
  organisasi: {
    key: 'organisasi',
    name: 'Struktur Organisasi RT',
    category: 'Pusat Informasi & Layanan',
    description: 'Bagan susunan pengurus RT',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  grafik: {
    key: 'grafik',
    name: 'Grafik & Statistik RT',
    category: 'Laporan & Analytics',
    description: 'Visualisasi demografi & tren keuangan',
    minPlan: 'starter',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'],
  },
  laporan: {
    key: 'laporan',
    name: 'Cetak Laporan Resmi (PDF/Excel)',
    category: 'Laporan & Analytics',
    description: 'Ekspor laporan resmi berkala RT',
    minPlan: 'bisnis',
    defaultRoles: ['admin'],
  },
  log_aktivitas: {
    key: 'log_aktivitas',
    name: 'Audit Log & Activity System',
    category: 'Laporan & Analytics',
    description: 'Rekam jejak tindakan user di sistem',
    minPlan: 'bisnis',
    defaultRoles: ['admin'],
  },
  wa_gateway: {
    key: 'wa_gateway',
    name: 'WhatsApp Broadcast & Gateway',
    category: 'Integrasi & Sistem',
    description: 'Kirim pengingat iuran & pengumuman via WA',
    minPlan: 'premium',
    defaultRoles: ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'],
  },
  users: {
    key: 'users',
    name: 'Manajemen User & Hak Akses',
    category: 'Integrasi & Sistem',
    description: 'Kelola akun user & hak akses per halaman',
    minPlan: 'starter',
    defaultRoles: ['admin'],
  },
  pengaturan: {
    key: 'pengaturan',
    name: 'Pengaturan Sistem & AI',
    category: 'Integrasi & Sistem',
    description: 'Pengaturan umum, API key, & backup',
    minPlan: 'starter',
    defaultRoles: ['admin'],
  },
};

/**
 * Checks if a menu feature is unlocked in the current tenant's subscription plan.
 * Driven by the plan's `menuKeys` (configurable per-plan by superadmin), not a hardcoded rank.
 */
export function isMenuAllowedByPlan(menuKey: string, tenantPlanMenuKeys: string[] = []): boolean {
  const def = PERMISSION_REGISTRY[menuKey];
  if (!def) return true;

  return tenantPlanMenuKeys.includes(menuKey);
}

/**
 * Checks if a user has RBAC permission for a given menu (by role or explicitly in allowedMenus).
 */
export function hasUserMenuPermission(
  menuKey: string,
  userRole: UserRole = 'warga',
  allowedMenus: string[] = []
): boolean {
  if (userRole === 'admin') return true;

  const def = PERMISSION_REGISTRY[menuKey];

  // If user has custom allowedMenus explicitly configured:
  if (Array.isArray(allowedMenus) && allowedMenus.length > 0) {
    return allowedMenus.includes(menuKey);
  }

  // Fallback to role defaults
  if (!def) return false;
  return def.defaultRoles.includes(userRole);
}

/**
 * Combines Plan Entitlement + User RBAC check.
 */
export function canAccessMenu(
  menuKey: string,
  userRole: UserRole = 'warga',
  allowedMenus: string[] = [],
  tenantPlanMenuKeys: string[] = []
): { allowed: boolean; reason?: 'plan' | 'role' } {
  const allowedByPlan = isMenuAllowedByPlan(menuKey, tenantPlanMenuKeys);
  if (!allowedByPlan) {
    return { allowed: false, reason: 'plan' };
  }

  const allowedByRole = hasUserMenuPermission(menuKey, userRole, allowedMenus);
  if (!allowedByRole) {
    return { allowed: false, reason: 'role' };
  }

  return { allowed: true };
}
