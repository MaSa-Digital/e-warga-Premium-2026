# E-Warga Premium

Sistem manajemen warga RT dalam monorepo: frontend React (Vite) + API Express + PostgreSQL.

## Struktur

```
apps/
  web/    Frontend React + Vite (port 3000)
  api/    REST API Express + Prisma (port 4000)
```

## Prasyarat

- Node.js 20+
- PostgreSQL 16+ (database `sama-warga`)

## Setup

1. Install dependensi di root:

```bash
npm install
```

2. Salin environment:

```bash
copy apps\api\.env.example apps\api\.env
copy apps\web\.env.example apps\web\.env
```

Isi `DATABASE_URL` di `apps/api/.env`, contoh:

```
DATABASE_URL="postgresql://postgres:password@localhost:5432/sama-warga?schema=public"
```

3. Buat database, generate Prisma client, push schema, dan seed data dummy:

```bash
npm run db:setup
```

4. Jalankan API dan frontend bersamaan:

```bash
npm run dev
```

- Frontend: http://localhost:3000
- API health: http://localhost:4000/api/health

## Multi-tenant

Setiap RT adalah tenant terpisah, diidentifikasi lewat **kode RT (slug)**.

| Halaman | URL |
|---|---|
| Homepage | http://localhost:3000/ |
| Registrasi RT | http://localhost:3000/daftar |
| Pembayaran | http://localhost:3000/pembayaran/:orderId |
| Login tenant | http://localhost:3000/login |
| Dashboard | http://localhost:3000/app |

Payment gateway dipilih dari tabel `system_config` key `payment_gateway` (`provider`: `tripay` / `midtrans` / `xendit` / `ipaymu` / `doku`). Jika kredensial kosong, mode sandbox memakai tombol **Simulasi bayar**.

Demo tenant slug: `puri-nirwana`

## Akun seed

| Username | Password | Role |
|---|---|---|
| osadarmawan | logik@123 | admin |
| sekretaris_rt | sekretaris123 | sekertaris |
| subandriyo | bendahara123 | bendahara |
| wachid | humas123 | staff |
| mulyono | satpam123 | satpam |
| warga | warga123 | warga |

## Script berguna

- `npm run dev:web` — frontend saja
- `npm run dev:api` — API saja
- `npm run db:seed` — seed ulang data kosong
- `npm run build` — build semua workspace
