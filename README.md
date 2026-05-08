# 🎓 Ijazah TK - Tutorial Menjalankan Aplikasi

Tutorial lengkap langkah demi langkah untuk menjalankan aplikasi **Sistem Pembuatan Ijazah Multi-Tenant** di lingkungan lokal Anda. Aplikasi ini menggunakan arsitektur *monorepo* (TurboRepo) yang terdiri dari Backend (Express.js) dan Frontend (Next.js).

## 📋 Persyaratan Sistem (Prerequisites)
Pastikan Anda telah menginstal perangkat lunak berikut pada komputer Anda sebelum memulai:
- **Node.js** (Minimal versi 20 atau lebih baru)
- **Docker Desktop** (atau Docker Engine & Docker Compose) - *Wajib untuk Database & Redis*
- **Git** (Opsional, untuk melakukan *clone* repository)
- **PostgreSQL Client / psql** (Opsional, untuk mengeksekusi script RLS)

---

## 🚀 Langkah-langkah Instalasi & Menjalankan Aplikasi

### 1. Kloning dan Instalasi Dependensi
Buka terminal/command prompt, kloning repository ini, dan jalankan proses instalasi:
```bash
# Clone repository
git clone <repo-url> ijazah-tk
cd ijazah-tk

# Install semua dependensi project (menggunakan npm workspaces)
npm install
```

### 2. Konfigurasi Environment Variables (`.env`)
Aplikasi membutuhkan konfigurasi environment. Anda perlu membuat/menyalin file `.env`.

**Untuk Backend API (`apps/api/`)**
Secara default file `.env` sudah harus berisi pengaturan koneksi ke database dan redis. Pastikan di dalam `apps/api/.env` terdapat konfigurasi seperti berikut:
```env
DATABASE_URL="postgresql://postgres:postgres123@localhost:5432/ijazah_tk?schema=public"
REDIS_URL="redis://localhost:6379"
API_PORT=4000
FRONTEND_URL="http://localhost:3000"
JWT_SECRET="rahasia-negara-super-aman-sekali-123!"
JWT_EXPIRES_IN="7d"
UPLOAD_DIR="./uploads"
```

**Untuk Frontend Web (`apps/web/`)**
Buat file `apps/web/.env` dan isi dengan konfigurasi URL API:
```env
NEXT_PUBLIC_API_URL="http://localhost:4000"
```

### 3. Menjalankan Layanan Database & Redis (Docker)
Aplikasi ini sangat bergantung pada PostgreSQL (untuk Database utama), Redis (untuk sistem *Queue / Background Jobs* BullMQ), dan MinIO.

Jalankan container menggunakan perintah berikut dari **folder root/utama project**:
```bash
docker-compose up -d
```
*Tunggu beberapa detik hingga container `ijazah-tk-db` dan `ijazah-tk-redis` berstatus 'running'.*

### 4. Setup Database (Migrasi & Seeding)
Setelah database aktif, kita harus membuat struktur tabel dan mengisi data awal (seeding). Buka terminal baru dan jalankan:

```bash
# Pindah ke direktori backend API
cd apps/api

# Jalankan migrasi Prisma untuk membuat tabel di database
npx prisma migrate dev

# Jalankan seeding (untuk membuat akun Admin/TK bawaan)
npx prisma db seed
```

### 5. Mengaktifkan Keamanan Database (RLS Policies)
*(Sangat Penting!)* Karena aplikasi ini Multi-Tenant, kita memanfaatkan Row-Level Security (RLS) pada PostgreSQL agar data siswa & template antar TK tidak bercampur.

Eksekusi file SQL RLS tersebut:
```bash
# Dari dalam folder apps/api (atau bisa dijalankan melalui DBeaver/pgAdmin)
psql -U postgres -d ijazah_tk -h localhost -f prisma/rls-policies.sql
```
*(Password default database: `postgres123` atau sesuaikan dengan konfigurasi Anda).*

### 6. Menjalankan Server Aplikasi (Backend & Frontend)
Setelah semua persiapan sistem, database, dan environment selesai, Anda sekarang dapat menjalankan aplikasinya.

```bash
# Kembali ke root folder ijazah-tk
cd ../../  

# Jalankan Turbo Repo dev server
npm run dev
```

Perintah di atas akan menjalankan kedua layanan secara bersamaan:
- **Backend API**: berjalan di `http://localhost:4000`
- **Frontend Web**: berjalan di `http://localhost:3000`

---

## 💻 Menggunakan Aplikasi (Demo Login)

Akses antarmuka aplikasi melalui browser Anda pada URL:
👉 **http://localhost:3000**

Gunakan kredensial (akun bawaan dari proses seeding) berikut untuk masuk ke dashboard:
- **Email**: `admin@tkharapanbangsa.sch.id`
- **Password**: `password123`

### 💡 Alur Kerja Utama Aplikasi:
1. **Atur Template**: Buka menu **Template**, buat desain tata letak (layout) seperti letak nama siswa, tempat tanggal lahir, nomor ijazah, dan unggah gambar *Background* bingkai sertifikat.
2. **Kelola Siswa**: Buka menu **Siswa**, Anda dapat menambahkan siswa satu per satu atau menggunakan fitur **Import dari file Excel**.
3. **Generate Massal**: Buka menu **Generate**, pilih batch/tahun ajaran siswa dan Template Ijazah yang akan digunakan.
4. **Proses Latar Belakang**: Klik tombol Generate, server akan memproses PDF satu per satu menggunakan sistem Queue secara asinkron tanpa membebani browser.
5. **Download Hasil**: Anda dapat mengunduh dokumen Ijazah berformat `.zip` atau PDF langsung dengan fitur *QR Code* verifikasi keaslian terlampir.

---

## 📂 Struktur Proyek Singkat
```text
ijazah-tk/
├── apps/
│   ├── api/          # Backend (Node.js + Express + Prisma + BullMQ)
│   └── web/          # Frontend (Next.js 14 App Router + Konva.js)
├── docker/
│   └── init.sql      # Script inisialisasi awal database Docker
├── docker-compose.yml# Konfigurasi container service DB & Redis
└── package.json      # Konfigurasi Monorepo (Turbo)
```
