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

async function main() {
  await prisma.plan.upsert({
    where: { code: 'starter' },
    update: {
      name: 'Starter',
      description: 'Untuk komunitas kecil yang baru mulai rapi: RT, kampung, atau kos.',
      features: ['Data warga & KK', 'Iuran & kas bersama', 'Pengumuman', '1 admin + 3 pengurus'],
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
      sortOrder: 1,
    },
  });
  await prisma.plan.upsert({
    where: { code: 'premium' },
    update: {
      name: 'Premium',
      description: 'Paket lengkap untuk komunitas aktif yang butuh WhatsApp dan laporan.',
      features: ['Semua fitur Starter', 'WA Gateway', 'Bank sampah & aset', 'Laporan & grafik', 'Support prioritas'],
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
      sortOrder: 3,
    },
  });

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
    update: { status: 'active' },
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
      ownerName: 'Osa Darmawan',
      ownerEmail: 'osadarmawan@gmail.com',
      ownerPhone: '081200000002',
      status: 'active',
      planId: 'plan_premium',
      paidUntil: new Date('2027-12-31'),
    },
  });
  console.log('Seeded platform plans, system_config, demo tenant');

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

  if ((await prisma.user.count()) === 0) {
    for (const user of data.users) {
      const { password, ...rest } = user;
      await prisma.user.create({
        data: {
          ...rest,
          tenantId: 'demo',
          allowedMenus: rest.allowedMenus || [],
          passwordHash: await bcrypt.hash(password, 10),
        },
      });
    }
    console.log(`Seeded users (${data.users.length})`);
  } else {
    console.log('Skip users (already has rows)');
  }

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
