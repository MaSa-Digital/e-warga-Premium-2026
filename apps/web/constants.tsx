
import React from 'react';

export const COLORS = {
  primary: '#0f172a', // Slate 900
  secondary: '#64748b', // Slate 500
  accent: '#f59e0b', // Amber 500 (Gold accent)
  success: '#10b981', // Emerald 500
  danger: '#ef4444', // Red 500
};

export const ICONS = {
  Dashboard: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  ),
  Users: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  Wallet: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  ),
  Trash: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  Bell: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  Calendar: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Bank: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v20M12 14v20M16 14v20M3 10h18M3 14h18M3 7l9-4 9 4M4 21h16" />
    </svg>
  ),
  Recycle: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  ChartBar: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  DocumentText: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  Cog: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  Printer: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
    </svg>
  ),
  Mail: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  Hierarchy: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
    </svg>
  ),
  UserGroup: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  Shield: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  Mudik: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  Heart: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
  Box: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
  MessageSquare: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
  ),
  Map: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  ),
  Move: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  WhatsApp: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .018 5.396.015 12.03a11.811 11.811 0 001.592 5.918L0 24l6.108-1.604a11.82 11.82 0 005.937 1.587h.005c6.634 0 12.032-5.396 12.035-12.031a11.85 11.85 0 00-3.527-8.503z"/>
    </svg>
  ),
  Panic: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    </svg>
  ),
};

const ALL_ROLES = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam', 'warga'];
const ALL_STAFF = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'];
const WARGA_ACCESS = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'];
const SATPAM_ACCESS = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'];
const ADMIN_ONLY = ['admin'];

// Grouped to mirror PERMISSION_REGISTRY's `category` field 1:1 (apps/web/utils/rbacPermissions.ts) —
// each group below = one RBAC category, and every item's `name`/`key` is a distinct, dedicated
// PERMISSION_REGISTRY entry (one menu = one RBAC key, no two items sharing a key within a group).
export const NAV_ITEMS = [
  { name: 'Dashboard Utama', key: 'dashboard', path: '/app', icon: ICONS.Dashboard, roles: ALL_ROLES },
  {
    // Category: Kewargaan
    name: 'Kewargaan',
    key: 'warga',
    path: '/app/warga',
    icon: ICONS.Users,
    roles: WARGA_ACCESS,
    subItems: [
      { name: 'Dashboard Warga', key: 'warga_dashboard', path: '/app/warga?filter=dashboard', roles: ALL_STAFF },
      { name: 'Data Warga & KK', key: 'warga', path: '/app/warga', roles: WARGA_ACCESS },
      { name: 'Self Registration Warga', key: 'warga_self_registrasi', path: '/app/warga?filter=verifikasi', roles: ALL_STAFF },
      { name: 'Warga Pindah', key: 'warga_pindah', path: '/app/warga?filter=pindah', roles: ALL_STAFF },
      { name: 'Warga Meninggal', key: 'warga_meninggal', path: '/app/warga?filter=meninggal', roles: ALL_STAFF },
      { name: 'Janda & Duda', key: 'warga_janda_duda', path: '/app/warga?filter=janda-duda', roles: ALL_STAFF },
      { name: 'Peta Leaflet Warga', key: 'denah', path: '/app/denah', roles: WARGA_ACCESS },
      { name: 'Denah Matriks Warga', key: 'denah_matriks', path: '/app/denah-old', roles: WARGA_ACCESS },
    ]
  },
  {
    // Category: Keamanan & Ketertiban
    name: 'Keamanan & Ketertiban',
    key: 'mudik',
    path: '/app/mudik',
    icon: ICONS.Shield,
    roles: ALL_ROLES,
    subItems: [
      { name: 'Data Mudik Warga', key: 'mudik', path: '/app/mudik', roles: WARGA_ACCESS },
      { name: 'Peta Mudik Warga', key: 'mudik_peta', path: '/app/mudik/denah', roles: WARGA_ACCESS },
      { name: 'Satpam & Jadwal Jaga', key: 'satpam', path: '/app/mudik/jaga', roles: SATPAM_ACCESS },
      { name: 'Buku Tamu Digital', key: 'tamu', path: '/app/mudik/tamu', roles: WARGA_ACCESS },
      { name: 'Penerimaan Paket Kurir', key: 'paket', path: '/app/mudik/paket', roles: WARGA_ACCESS },
      { name: 'Tombol Panic / Darurat', key: 'panic', path: '/app/mudik/panic', roles: SATPAM_ACCESS }
    ]
  },
  {
    // Category: Keuangan RT
    name: 'Keuangan RT',
    key: 'iuran',
    path: '/app/iuran',
    icon: ICONS.Wallet,
    roles: WARGA_ACCESS,
    subItems: [
      { name: 'Iuran Warga', key: 'iuran', path: '/app/iuran', roles: WARGA_ACCESS },
      { name: 'Master Iuran', key: 'iuran_master', path: '/app/iuran/master', roles: ALL_STAFF },
      { name: 'Iuran per Rumah', key: 'iuran_rumah', path: '/app/iuran/rumah', roles: ALL_STAFF },
      { name: 'Kas RT (Pemasukan/Pengeluaran)', key: 'kas_rt', path: '/app/kas-rt', roles: ALL_STAFF },
      { name: 'Kas Gang / Lorong', key: 'kas_gang', path: '/app/kas-gang', roles: ALL_STAFF },
      { name: 'Dana Sosial', key: 'dana_sosial', path: '/app/dana-sosial', roles: ALL_STAFF },
    ]
  },
  {
    // Category: Lingkungan & Aset
    name: 'Lingkungan & Aset',
    key: 'bank_sampah',
    path: '/app/bank-sampah',
    icon: ICONS.Box,
    roles: ALL_STAFF,
    subItems: [
      { name: 'Bank Sampah Warga', key: 'bank_sampah', path: '/app/bank-sampah', roles: ALL_STAFF },
      { name: 'Jadwal Sampah', key: 'sampah', path: '/app/sampah', roles: ALL_STAFF },
      { name: 'Aset RT & Peminjaman', key: 'aset', path: '/app/aset', roles: ALL_STAFF },
    ]
  },
  {
    // Category: Pusat Informasi & Layanan
    name: 'Pusat Informasi & Layanan',
    key: 'pengumuman',
    path: '/app/pengumuman',
    icon: ICONS.Bell,
    roles: WARGA_ACCESS,
    subItems: [
      { name: 'Pengumuman RT', key: 'pengumuman', path: '/app/pengumuman', roles: ALL_STAFF },
      { name: 'Jadwal Kegiatan Warga', key: 'kegiatan', path: '/app/kegiatan', roles: ALL_STAFF },
      { name: 'Kotak Saran & Aspirasi', key: 'saran', path: '/app/saran', roles: ALL_STAFF },
      { name: 'Struktur Organisasi RT', key: 'organisasi', path: '/app/organisasi', roles: WARGA_ACCESS },
    ]
  },
  {
    // Category: Persuratan Digital
    name: 'Persuratan Digital',
    key: 'surat',
    path: '/app/surat',
    icon: ICONS.DocumentText,
    roles: WARGA_ACCESS,
    subItems: [
      { name: 'Permohonan Surat Warga', key: 'surat', path: '/app/surat', roles: WARGA_ACCESS },
      { name: 'Riwayat Surat', key: 'surat_riwayat', path: '/app/surat?section=history', roles: WARGA_ACCESS },
      { name: 'Persetujuan Surat', key: 'surat_persetujuan', path: '/app/surat?section=approval', roles: ALL_STAFF },
      { name: 'Konfigurasi Surat', key: 'surat_konfigurasi', path: '/app/surat?section=config', roles: ADMIN_ONLY },
      { name: 'Pratinjau Surat (A4)', key: 'surat_pratinjau', path: '/app/surat?section=preview', roles: ADMIN_ONLY },
      { name: 'Template Surat', key: 'surat_template', path: '/app/surat/template', roles: ADMIN_ONLY },
    ]
  },
  {
    // Category: Laporan & Analytics
    name: 'Laporan & Analytics',
    key: 'grafik',
    path: '/app/grafik-laporan',
    icon: ICONS.ChartBar,
    roles: WARGA_ACCESS,
    subItems: [
      { name: 'Grafik & Statistik RT', key: 'grafik', path: '/app/grafik-laporan', roles: WARGA_ACCESS },
      { name: 'Cetak Laporan Resmi (PDF/Excel)', key: 'laporan', path: '/app/laporan', roles: ADMIN_ONLY },
      { name: 'Audit Log & Activity System', key: 'log_aktivitas', path: '/app/log-aktivitas', roles: ADMIN_ONLY },
    ]
  },
  {
    // Category: Integrasi & Sistem
    name: 'Integrasi & Sistem',
    key: 'wa_gateway',
    path: '/app/wa-gateway',
    icon: ICONS.Cog,
    roles: ALL_STAFF,
    subItems: [
      { name: 'WhatsApp Broadcast & Gateway', key: 'wa_gateway', path: '/app/wa-gateway', roles: ALL_STAFF },
      { name: 'Manajemen User & Hak Akses', key: 'users', path: '/app/users', roles: ALL_STAFF },
      { name: 'Pengaturan Sistem & AI', key: 'pengaturan', path: '/app/pengaturan', roles: ALL_STAFF },
    ]
  },
];
