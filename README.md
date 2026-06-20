# POS Toko Material Ci Ali — Next.js Fullstack

Aplikasi kasir dan manajemen toko (Point of Sales) berbasis web untuk toko material/bangunan milik Ci Ali.  
Dibangun sepenuhnya dengan **Next.js 14** (App Router) + **Prisma** + **Tailwind CSS** sebagai proyek fullstack tunggal.

---

## Fitur Utama

- **Kasir (POS)** — transaksi penjualan dengan barcode scan & input suara
- **Manajemen Inventori** — stok, foto lokasi rak, `coordinate_tag` per barang
- **Kontrol Akses Berbasis Peran (RBAC)** — `owner` dan `employee` via JWT + proxy
- **Prediksi Stok & Laporan Harian** — analitik berbasis data penjualan 14 hari
- **Notifikasi Web** — popup laporan harian & peringatan stok kritis di navbar (Owner)
- **Input Suara** — pencarian barang menggunakan Web Speech API
- **Aksesibilitas Tinggi** — font besar, kontras tinggi, navigasi sederhana untuk pengguna lansia

---

## Tech Stack


| Layer            | Teknologi                    |
| ---------------- | ---------------------------- |
| Framework        | Next.js 14 (App Router)      |
| Database ORM     | Prisma + MySQL               |
| Auth             | JWT (jose) + httpOnly Cookie |
| State Management | Zustand                      |
| Styling          | Tailwind CSS 3               |
| Barcode          | `@zxing/library`             |
| Voice Input      | Web Speech API               |
| Validasi         | Zod                          |


---

## Struktur Proyek

```
manjstocknkasir/
├── app/
│   ├── (auth)/login/       # Halaman login (tanpa Navbar)
│   ├── (main)/             # Halaman utama (dengan Navbar)
│   │   ├── dashboard/
│   │   ├── pos/
│   │   ├── inventory/
│   │   ├── analytics/      # Owner only
│   └── api/                # Next.js Route Handlers (REST API)
│       ├── auth/
│       ├── products/
│       ├── customers/
│       ├── transactions/
│       ├── analytics/
│       └── notifications/
├── components/             # Shared React components
├── lib/
│   ├── services/           # Business logic (TransactionService, dll.)
│   ├── auth.ts             # JWT helpers
│   ├── prisma.ts           # Prisma client singleton
│   └── types.ts            # Shared TypeScript types
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Data awal
├── stores/                 # Zustand stores (auth, toast, notifications)
├── proxy.ts                # Auth & RBAC proxy (Next.js 16)
└── ...config files
```

---

## Prasyarat

- Node.js >= 18
- PostgreSQL (via `DATABASE_URL`)

---

## Setup & Menjalankan

```bash
# 1. Install dependencies
npm install

# 2. Salin file env dan isi variabel yang diperlukan
cp .env.example .env

# 3. Generate Prisma Client
npx prisma generate

# 4. Buat tabel database
npx prisma migrate dev --name init

# 5. Isi data awal
npm run db:seed

# 6. Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

---

## Variabel `.env` yang Wajib Diisi

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
JWT_SECRET="string-acak-panjang-dan-aman"
```

---

## Akun Default (Seeder)


| Peran    | Email                                         | Password |
| -------- | --------------------------------------------- | -------- |
| Owner    | [owner@toko.com](mailto:owner@toko.com)       | password |
| Employee | [employee@toko.com](mailto:employee@toko.com) | password |


---

## API Endpoints Utama


| Method       | Endpoint                          | Akses  | Deskripsi                |
| ------------ | --------------------------------- | ------ | ------------------------ |
| GET          | `/api/health`                     | Public | Health check             |
| POST         | `/api/auth/login`                 | Public | Login                    |
| POST         | `/api/auth/logout`                | Auth   | Logout                   |
| GET          | `/api/auth/me`                    | Auth   | User saat ini            |
| GET          | `/api/products`                   | Auth   | Daftar produk            |
| GET          | `/api/products/barcode/:code`     | Auth   | Cari by barcode          |
| POST         | `/api/products`                   | Owner  | Tambah produk            |
| PUT          | `/api/products/:id`               | Owner  | Update produk            |
| DELETE       | `/api/products/:id`               | Owner  | Hapus produk             |
| PUT          | `/api/products/:id/cost-price`    | Owner  | Update harga modal       |
| GET/POST/PUT | `/api/products/:id/location`      | Auth   | Lokasi rak               |
| GET          | `/api/customers`                  | Auth   | Daftar pelanggan         |
| POST         | `/api/transactions`               | Auth   | Buat transaksi           |
| GET          | `/api/analytics/stock-prediction` | Owner  | Prediksi stok            |
| GET          | `/api/analytics/daily-report`     | Owner  | Laporan harian           |
| GET          | `/api/notifications/summary`      | Owner  | Ringkasan notifikasi web |


---

## Build Produksi

```bash
npm run build
npm start
```

