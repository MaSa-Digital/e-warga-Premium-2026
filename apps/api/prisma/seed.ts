import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const prisma = new PrismaClient();
const seedPath = join(dirname(fileURLToPath(import.meta.url)), 'seed-data.json');
const data = JSON.parse(readFileSync(seedPath, 'utf8'));

async function seedIfEmpty(count: number, label: string, insert: () => Promise<unknown>) {
  if (count > 0) {
    console.log(`Skip ${label} (already has ${count} rows)`);
    return;
  }
  await insert();
  console.log(`Seeded ${label}`);
}

// Canonical menu/feature keys, mirrored from apps/web/utils/rbacPermissions.ts PERMISSION_REGISTRY.
// These arrays reproduce the old hardcoded plan-rank behavior exactly, so seeding/re-seeding never
// changes existing tenant access until a superadmin edits a plan's menuKeys afterwards.
const STARTER_MENU_KEYS = [
  'dashboard', 'warga', 'warga_dashboard', 'warga_pindah', 'warga_meninggal', 'warga_janda_duda',
  'denah', 'denah_matriks', 'mudik', 'mudik_peta', 'satpam', 'tamu', 'iuran', 'iuran_master', 'iuran_rumah',
  'kas_rt', 'sampah', 'pengumuman', 'kegiatan', 'saran', 'organisasi', 'grafik', 'users', 'pengaturan',
];
const PREMIUM_MENU_KEYS = [
  ...STARTER_MENU_KEYS,
  'warga_self_registrasi',
  'paket', 'panic', 'kas_gang', 'dana_sosial', 'bank_sampah', 'aset',
  'surat', 'surat_riwayat', 'surat_persetujuan', 'surat_konfigurasi', 'surat_pratinjau', 'surat_template', 'wa_gateway',
];
const BISNIS_MENU_KEYS = [...PREMIUM_MENU_KEYS, 'laporan', 'log_aktivitas'];

// Initial catalog rows for MenuPermission, mirrored from apps/web/utils/rbacPermissions.ts
// PERMISSION_REGISTRY. Seeding only ever fills in MISSING keys (upsert `update: {}`) — once a
// superadmin edits a row's name/description/category here, re-seeding never overwrites it.
const MENU_PERMISSIONS_SEED: { key: string; name: string; description: string; category: string }[] = [
  { key: 'dashboard', name: 'Dashboard Utama', description: 'Ringkasan aktivitas & statistik RT', category: 'Dashboard' },
  { key: 'warga', name: 'Data Warga & KK', description: 'Melihat & mengelola data warga', category: 'Kewargaan' },
  { key: 'warga_dashboard', name: 'Dashboard Warga', description: 'Ringkasan statistik & komposisi data warga', category: 'Kewargaan' },
  { key: 'warga_self_registrasi', name: 'Self Registration Warga', description: 'Link undangan pendaftaran mandiri & verifikasi warga baru', category: 'Kewargaan' },
  { key: 'warga_pindah', name: 'Warga Pindah', description: 'Daftar warga yang berstatus pindah domisili', category: 'Kewargaan' },
  { key: 'warga_meninggal', name: 'Warga Meninggal', description: 'Daftar warga yang berstatus meninggal dunia', category: 'Kewargaan' },
  { key: 'warga_janda_duda', name: 'Janda & Duda', description: 'Daftar warga dengan status janda, duda, atau cerai', category: 'Kewargaan' },
  { key: 'denah', name: 'Peta Leaflet Warga', description: 'Peta interaktif rumah warga berbasis Leaflet', category: 'Kewargaan' },
  { key: 'denah_matriks', name: 'Denah Matriks Warga', description: 'Denah rumah warga tampilan grid/matriks (versi lama)', category: 'Kewargaan' },
  { key: 'mudik', name: 'Data Mudik Warga', description: 'Pencatatan status mudik & laporan rumah kosong', category: 'Keamanan & Ketertiban' },
  { key: 'mudik_peta', name: 'Peta Mudik Warga', description: 'Peta lokasi & sebaran rumah warga yang sedang mudik', category: 'Keamanan & Ketertiban' },
  { key: 'satpam', name: 'Satpam & Jadwal Jaga', description: 'Jadwal ronda & tugas satpam', category: 'Keamanan & Ketertiban' },
  { key: 'tamu', name: 'Buku Tamu Digital', description: 'Pencatatan tamu & pengunjung RT', category: 'Keamanan & Ketertiban' },
  { key: 'paket', name: 'Penerimaan Paket Kurir', description: 'Notifikasi & serah terima paket kurir', category: 'Keamanan & Ketertiban' },
  { key: 'panic', name: 'Tombol Panic / Darurat', description: 'Sistem peringatan darurat real-time', category: 'Keamanan & Ketertiban' },
  { key: 'iuran', name: 'Iuran Warga', description: 'Pembayaran & histori iuran bulanan', category: 'Keuangan RT' },
  { key: 'iuran_master', name: 'Master Iuran', description: 'Pengaturan jenis & template tagihan iuran', category: 'Keuangan RT' },
  { key: 'iuran_rumah', name: 'Iuran per Rumah', description: 'Tagihan iuran custom per rumah/kavling', category: 'Keuangan RT' },
  { key: 'kas_rt', name: 'Kas RT (Pemasukan/Pengeluaran)', description: 'Pencatatan arus kas utama RT', category: 'Keuangan RT' },
  { key: 'kas_gang', name: 'Kas Gang / Lorong', description: 'Pengelolaan kas terpisah tiap gang', category: 'Keuangan RT' },
  { key: 'dana_sosial', name: 'Dana Sosial', description: 'Penyaluran bantuan & kas duka/sosial', category: 'Keuangan RT' },
  { key: 'bank_sampah', name: 'Bank Sampah Warga', description: 'Setoran sampah & perhitungan saldo warga', category: 'Lingkungan & Aset' },
  { key: 'sampah', name: 'Jadwal Sampah', description: 'Jadwal pengambilan & kebersihan', category: 'Lingkungan & Aset' },
  { key: 'aset', name: 'Aset RT & Peminjaman', description: 'Inventaris inventarisasi barang & peminjaman', category: 'Lingkungan & Aset' },
  { key: 'pengumuman', name: 'Pengumuman RT', description: 'Publikasi pengumuman & berita RT', category: 'Pusat Informasi & Layanan' },
  { key: 'kegiatan', name: 'Jadwal Kegiatan Warga', description: 'Kerja bakti, arisan, & agenda RT', category: 'Pusat Informasi & Layanan' },
  { key: 'saran', name: 'Kotak Saran & Aspirasi', description: 'Aspirasi & keluhan dari warga', category: 'Pusat Informasi & Layanan' },
  { key: 'organisasi', name: 'Struktur Organisasi RT', description: 'Bagan susunan pengurus RT', category: 'Pusat Informasi & Layanan' },
  { key: 'surat', name: 'Permohonan Surat Warga', description: 'Pengajuan surat pengantar KTP/KK/Domisili', category: 'Persuratan Digital' },
  { key: 'surat_riwayat', name: 'Riwayat Surat', description: 'Riwayat & status permohonan surat warga', category: 'Persuratan Digital' },
  { key: 'surat_persetujuan', name: 'Persetujuan Surat', description: 'Verifikasi, setujui, atau tolak permohonan surat warga', category: 'Persuratan Digital' },
  { key: 'surat_konfigurasi', name: 'Konfigurasi Surat', description: 'Isi data & jenis surat saat staff membuatkan surat untuk warga', category: 'Persuratan Digital' },
  { key: 'surat_pratinjau', name: 'Pratinjau Surat (A4)', description: 'Pratinjau & cetak surat pengantar format A4', category: 'Persuratan Digital' },
  { key: 'surat_template', name: 'Template Surat', description: 'Kelola & rancang template surat pengantar', category: 'Persuratan Digital' },
  { key: 'grafik', name: 'Grafik & Statistik RT', description: 'Visualisasi demografi & tren keuangan', category: 'Laporan & Analytics' },
  { key: 'laporan', name: 'Cetak Laporan Resmi (PDF/Excel)', description: 'Ekspor laporan resmi berkala RT', category: 'Laporan & Analytics' },
  { key: 'log_aktivitas', name: 'Audit Log & Activity System', description: 'Rekam jejak tindakan user di sistem', category: 'Laporan & Analytics' },
  { key: 'wa_gateway', name: 'WhatsApp Broadcast & Gateway', description: 'Kirim pengingat iuran & pengumuman via WA', category: 'Integrasi & Sistem' },
  { key: 'users', name: 'Manajemen User & Hak Akses', description: 'Kelola akun user & hak akses per halaman', category: 'Integrasi & Sistem' },
  { key: 'pengaturan', name: 'Pengaturan Sistem & AI', description: 'Pengaturan umum, API key, & backup', category: 'Integrasi & Sistem' },
];

async function main() {
  await prisma.plan.upsert({
    where: { code: 'starter' },
    update: {
      name: 'Starter',
      description: 'Untuk komunitas kecil yang baru mulai rapi: RT, kampung, atau kos.',
      features: ['Data warga & KK', 'Iuran & kas bersama', 'Pengumuman', '1 admin + 3 pengurus'],
      menuKeys: STARTER_MENU_KEYS,
    },
    create: {
      id: 'plan_starter',
      code: 'starter',
      name: 'Starter',
      description: 'Untuk komunitas kecil yang baru mulai rapi: RT, kampung, atau kos.',
      price: 150000,
      period: 'yearly',
      maxHouseholds: 150,
      features: ['Data warga & KK', 'Iuran & kas bersama', 'Pengumuman', '1 admin + 3 pengurus'],
      menuKeys: STARTER_MENU_KEYS,
      sortOrder: 1,
    },
  });
  await prisma.plan.upsert({
    where: { code: 'premium' },
    update: {
      name: 'Premium',
      description: 'Paket lengkap untuk komunitas aktif yang butuh WhatsApp dan laporan.',
      features: ['Semua fitur Starter', 'WA Gateway', 'Bank sampah & aset', 'Laporan & grafik', 'Support prioritas'],
      menuKeys: PREMIUM_MENU_KEYS,
    },
    create: {
      id: 'plan_premium',
      code: 'premium',
      name: 'Premium',
      description: 'Paket lengkap untuk komunitas aktif yang butuh WhatsApp dan laporan.',
      price: 350000,
      period: 'yearly',
      maxHouseholds: 500,
      features: ['Semua fitur Starter', 'WA Gateway', 'Bank sampah & aset', 'Laporan & grafik', 'Support prioritas'],
      menuKeys: PREMIUM_MENU_KEYS,
      highlight: true,
      sortOrder: 2,
    },
  });
  await prisma.plan.upsert({
    where: { code: 'bisnis' },
    update: {
      name: 'Bisnis',
      description: 'Untuk komplek, banyak cluster, atau pengelola profesional.',
      features: ['Semua fitur Premium', 'Multi pengurus tanpa batas', 'Onboarding dibantu', 'SLA 99.9%'],
      menuKeys: BISNIS_MENU_KEYS,
    },
    create: {
      id: 'plan_bisnis',
      code: 'bisnis',
      name: 'Bisnis',
      description: 'Untuk komplek, banyak cluster, atau pengelola profesional.',
      price: 750000,
      period: 'yearly',
      maxHouseholds: 5000,
      features: ['Semua fitur Premium', 'Multi pengurus tanpa batas', 'Onboarding dibantu', 'SLA 99.9%'],
      menuKeys: BISNIS_MENU_KEYS,
      sortOrder: 3,
    },
  });

  const superadminUsername = process.env.SUPERADMIN_USERNAME;
  const superadminPassword = process.env.SUPERADMIN_PASSWORD;
  if (superadminUsername && superadminPassword) {
    await prisma.platformAdmin.upsert({
      where: { username: superadminUsername },
      update: {},
      create: {
        username: superadminUsername,
        passwordHash: await bcrypt.hash(superadminPassword, 10),
        name: process.env.SUPERADMIN_NAME || 'Super Admin',
      },
    });
    console.log('Seeded platform superadmin account');
  } else {
    console.log('Skip superadmin seed (SUPERADMIN_USERNAME/SUPERADMIN_PASSWORD not set)');
  }

  for (let i = 0; i < MENU_PERMISSIONS_SEED.length; i++) {
    const item = MENU_PERMISSIONS_SEED[i];
    await prisma.menuPermission.upsert({
      where: { key: item.key },
      update: {},
      create: { ...item, sortOrder: i },
    });
  }
  console.log(`Seeded menu permission catalog (${MENU_PERMISSIONS_SEED.length} keys, missing ones only)`);

  await prisma.systemConfig.upsert({
    where: { key: 'payment_gateway' },
    update: {},
    create: {
      key: 'payment_gateway',
      value: {
        provider: 'midtrans',
        isSandbox: true,
        credentials: {
          midtrans: { serverKey: '', clientKey: '' },
          xendit: { secretKey: '' },
          tripay: { merchantCode: '', apiKey: '', privateKey: '' },
          ipaymu: { va: '', apiKey: '' },
          doku: { clientId: '', secretKey: '' },
        },
      },
    },
  });
  await prisma.systemConfig.upsert({
    where: { key: 'site' },
    update: {
      value: {
        name: 'E-Warga Premium',
        tagline: 'OS komunitas warga untuk Indonesia',
        contactWhatsapp: '6281234567890',
        contactEmail: 'halo@ewarga.id',
      },
    },
    create: {
      key: 'site',
      value: {
        name: 'E-Warga Premium',
        tagline: 'OS komunitas warga untuk Indonesia',
        contactWhatsapp: '6281234567890',
        contactEmail: 'halo@ewarga.id',
      },
    },
  });

  await prisma.tenant.upsert({
    where: { id: 'demo' },
    update: {
      status: 'active',
      planId: 'plan_bisnis',
      latitude: -6.229722,
      longitude: 106.860556,
      paidUntil: new Date('2029-12-31T23:59:59.000Z'),
    },
    create: {
      id: 'demo',
      slug: 'puri-nirwana',
      name: 'RT 011 / RW 008',
      perumahan: 'Perum. Puri Nirwana Residence',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      latitude: -6.229722,
      longitude: 106.860556,
      ownerName: 'Osa Darmawan',
      ownerEmail: 'osadarmawan@gmail.com',
      ownerPhone: '081200000002',
      status: 'active',
      planId: 'plan_bisnis',
      paidUntil: new Date('2029-12-31T23:59:59.000Z'),
    },
  });
  console.log('Seeded platform plans, system_config, demo tenant (Paket Bisnis - Semua Fitur Terbuka)');

  await seedIfEmpty(await prisma.resident.count(), 'residents', () =>
    prisma.resident.createMany({ data: data.residents })
  );

  await seedIfEmpty(await prisma.due.count(), 'dues', () => prisma.due.createMany({ data: data.dues }));
  await seedIfEmpty(await prisma.announcement.count(), 'announcements', () =>
    prisma.announcement.createMany({ data: data.announcements })
  );
  await seedIfEmpty(await prisma.activity.count(), 'activities', () =>
    prisma.activity.createMany({ data: data.activities })
  );
  await seedIfEmpty(await prisma.trashSchedule.count(), 'trashSchedules', () =>
    prisma.trashSchedule.createMany({ data: data.trashSchedules })
  );
  await seedIfEmpty(await prisma.kasRT.count(), 'kasRT', () => prisma.kasRT.createMany({ data: data.kasRT }));
  await seedIfEmpty(await prisma.kasGang.count(), 'kasGang', () => prisma.kasGang.createMany({ data: data.kasGang }));
  await seedIfEmpty(await prisma.bankSampah.count(), 'bankSampah', () =>
    prisma.bankSampah.createMany({ data: data.bankSampah })
  );
  await seedIfEmpty(await prisma.garbageSchedule.count(), 'garbageSchedules', () =>
    prisma.garbageSchedule.createMany({ data: data.garbageSchedules })
  );
  await seedIfEmpty(await prisma.letter.count(), 'letters', () => prisma.letter.createMany({ data: data.letters }));
  await seedIfEmpty(await prisma.suggestion.count(), 'suggestions', () =>
    prisma.suggestion.createMany({ data: data.suggestions })
  );
  await seedIfEmpty(await prisma.organizationMember.count(), 'organization', () =>
    prisma.organizationMember.createMany({ data: data.organization })
  );

  for (const user of data.users) {
    const { password, ...rest } = user;
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = await prisma.user.findFirst({
      where: { tenantId: 'demo', username: rest.username },
    });
    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          role: rest.role,
          name: rest.name,
          email: rest.email,
          passwordHash,
          allowedMenus: rest.allowedMenus || [],
        },
      });
    } else {
      await prisma.user.create({
        data: {
          ...rest,
          tenantId: 'demo',
          allowedMenus: rest.allowedMenus || [],
          passwordHash,
        },
      });
    }
  }
  console.log(`Seeded / verified demo users (${data.users.length})`);

  await seedIfEmpty(await prisma.mudik.count(), 'mudik', () => prisma.mudik.createMany({ data: data.mudik }));
  await seedIfEmpty(await prisma.securityGuard.count(), 'security', () =>
    prisma.securityGuard.createMany({ data: data.security })
  );
  await seedIfEmpty(await prisma.guestBook.count(), 'guestbook', () =>
    prisma.guestBook.createMany({ data: data.guestbook })
  );
  await seedIfEmpty(await prisma.packageItem.count(), 'packages', () =>
    prisma.packageItem.createMany({ data: data.packages })
  );
  await seedIfEmpty(await prisma.socialFund.count(), 'socialFund', () =>
    prisma.socialFund.createMany({ data: data.socialFund })
  );
  await seedIfEmpty(await prisma.asset.count(), 'assets', () => prisma.asset.createMany({ data: data.assets }));
  await seedIfEmpty(await prisma.assetLoan.count(), 'assetLoans', () =>
    prisma.assetLoan.createMany({ data: data.assetLoans })
  );

  await prisma.waConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      provider: 'Fonnte',
      apiKey: '',
      senderNumber: '',
      status: 'Disconnected',
      updatedAt: new Date().toISOString(),
      dueDate: '10',
    },
  });

  await prisma.socialFundSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default', period: 'Sebulan', maxTimes: 2 },
  });

  if ((await prisma.waTemplate.count()) === 0) {
    await prisma.waTemplate.createMany({
      data: [
        {
          id: '1',
          name: 'Tagihan Iuran Bulanan',
          category: 'Tagihan',
          content:
            'Halo [NAMA], ini adalah pengingat untuk iuran bulanan Anda di Blok [BLOK] No [NOMOR]. Jatuh tempo tanggal [TGL_JATUH_TEMPO]. Mohon segera melakukan pembayaran. Terima kasih.',
          variables: ['NAMA', 'BLOK', 'NOMOR', 'TGL_JATUH_TEMPO'],
        },
        {
          id: '2',
          name: 'Ajakan Kerja Bakti',
          category: 'Informasi',
          content:
            'Halo [NAMA], mari bergabung dalam kegiatan kerja bakti hari Minggu ini pukul 07.00 di lingkungan kita. Kebersihan adalah tanggung jawab bersama.',
          variables: ['NAMA'],
        },
      ],
    });
    console.log('Seeded waTemplates');
  }

  console.log('Database seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
