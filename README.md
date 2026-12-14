# PatraBooking - Smart Sport Arena & IoT Access Control Platform

**PatraBooking** (PJBOOK) adalah platform pemesanan sarana olahraga (Padel, Bulutangkis, Futsal, Tenis, Basket) yang terintegrasi secara *real-time* dengan mesin kontrol akses pintu otomatis (**IoT Door Lock & Turnstile Gate**) berbasis **QR Code** dan **PIN 6 Digit** (Hikvision DS-K1T342MFX), serta sistem **Pembayaran Otomatis** dengan notifikasi **Telegram Bot**.

---

## 🌟 Fitur Unggulan Sistem

### 1. Modul Pelanggan & Pemesanan (Frontend & Backend)
- **Form Reservasi Interaktif**: Pemilihan lapangan lengkap dengan foto, fasilitas, dan tarif per jam.
- **Deteksi Bentrok Jadwal Real-time**: Memastikan tidak ada jadwal yang tumpang tindih (*double booking*) pada lapangan dan jam yang sama.
- **Sistem Pembayaran Otomatis**: Konfirmasi pelunasan instan saat pemesanan dibuat (serta dukungan webhook gateway terverifikasi HMAC-SHA256 pada `/api/payments/webhook`).
- **Generator E-Tiket Pintar**: Menghasilkan **QR Code unik (Base64 data URL)** dan **PIN 6 Digit** yang berlaku pada jadwal booking (−15 menit sebelum hingga +10 menit setelah sesi).
- **Notifikasi Telegram Bot**: Pengiriman otomatis detail e-tiket dan kode akses pintu langsung ke Telegram Bot API (`TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`), dengan fallback log lokal bila token belum dikonfigurasi.

### 2. Integrasi Hardware IoT & Kontrol Akses Pintu (Hikvision DS-K1T342MFX)
- **ISAPI Auto-Provisioning & HTTP Listening Webhook**: Endpoint `POST /api/iot/hikvision/event` dan `POST /api/iot/access/validate` terhubung dengan terminal **Hikvision DS-K1T342MFX**.
- **Sinkronisasi Otomatis User, QR & PIN ke Terminal**: Saat booking lunas, backend mendaftarkan User, jadwal aktif (`Valid.beginTime` & `Valid.endTime`), QR Code (`CardNo`), dan PIN 6 Digit (`password`) ke unit DS-K1T342MFX via ISAPI HTTP Digest Auth.
- **Trigger Relay Pintu via ISAPI**: Membuka kunci pintu otomatis (`PUT /ISAPI/AccessControl/RemoteControl/door/1`) selama 5–7 detik (khusus Admin / Super Admin terautentikasi).
- **Script Diagnostik & Provisioning ISAPI**: Tersedia di [`iot/Hikvision_DS_K1T342MFX_ISAPI.js`](iot/Hikvision_DS_K1T342MFX_ISAPI.js).

### 3. Manajemen Hak Akses (Role-Based Access Control / RBAC)
- **Role CUSTOMER**: Pemesanan lapangan, melihat booking dan tiket miliknya sendiri.
- **Role ADMIN (Petugas Resepsionis)**: POS Walk-in on-site, cetak tiket, kelola member, memantau jadwal harian, dan kontrol pintu manual.
- **Role SUPER ADMIN (Pemilik / Pengelola)**: Akses penuh termasuk Master Data Lapangan, Akun Staf, Live Monitoring Audit Trail IoT, serta Dashboard & Ekspor Laporan (Harian/Mingguan/Bulanan/Tahunan ke CSV/PDF).

---

## 🏗️ Arsitektur Direktori Proyek

```
PATRABOOKING/
├── backend/                  # RESTful API Backend (Node.js & Express)
│   ├── src/
│   │   ├── config/           # Constants & Feature Flags
│   │   ├── controllers/      # Auth, Booking, Court, IoT, Member, Payment, Report, User
│   │   ├── db/               # Repository MySQL & In-Memory Fallback Eksplisit
│   │   ├── middleware/       # JWT Auth, RBAC, Webhook HMAC/IP Auth, Error Handler
│   │   ├── routes/           # Express Route Handlers
│   │   ├── services/         # IoT Gate Logic, Hikvision ISAPI, QR, VA Payment, Notif
│   │   ├── app.js            # Express app configuration & static SPA serving
│   │   └── server.js         # HTTP Server Entrypoint (Port 5050/5051/5052)
│   ├── tests/                # Automated tests (node --test)
│   ├── .env.example          # Template konfigurasi environment backend
│   └── package.json
├── frontend/                 # Frontend Single Page App (React 18 + Vite)
│   ├── src/
│   │   ├── components/       # Navbar
│   │   ├── context/          # AuthContext (Role Management & Session)
│   │   ├── pages/            # Customer, Admin, SuperAdmin (termodularisasi), Mobile UI
│   │   └── services/         # API Client SDK
│   └── package.json
├── database/                 # Database Schema & ERD
│   ├── patrabooking_phpmyadmin.sql  # Skema DDL & Seed MySQL / MariaDB (Aktif)
│   ├── schema.sql            # Skema DDL PostgreSQL (Referensi)
│   ├── seed.sql              # Seed PostgreSQL (Referensi)
│   └── erd_diagram.md        # Diagram ERD Mermaid & Relasi Antar Tabel
├── iot/                      # Sumber Daya Integrasi Hardware Hikvision DS-K1T342MFX
│   ├── Hikvision_DS_K1T342MFX_ISAPI.js
│   └── IOT_INTEGRATION_GUIDE.md
├── Dockerfile                # Multi-stage build Frontend + Backend (Port 5050)
├── docker-compose.yaml       # Deploy siap pakai untuk Coolify (App + MySQL 8.0)
├── .env.example              # Template variabel environment Docker Compose / Coolify
└── API_SPECIFICATION.md      # Dokumentasi Lengkap Endpoint API
```

---

## 🚀 Panduan Menjalankan Sistem di Localhost

### 1. Menjalankan Aplikasi (Single Port)
```bash
# Build frontend (jika belum ada frontend/dist)
cd frontend && npm install && npm run build && cd ..

# Jalankan server backend
cd backend && npm install && cp .env.example .env
# Sesuaikan .env (isi JWT_SECRET minimal 32 karakter; set ALLOW_MEMORY_FALLBACK=true jika tanpa MySQL)
node src/server.js
```

Buka browser di **`http://localhost:5050`** (atau `/admin` dan `/superadmin`).

### 2. Mode Pengembangan (Vite Hot-Reload)
```bash
# Terminal 1: Backend
npm run backend

# Terminal 2: Frontend (port 3000 dengan proxy /api ke :5050)
npm run frontend
```

### 3. Menjalankan Automated Tests
```bash
npm test
```

---

## 🐳 Deploy ke Coolify (Docker Compose)

Project telah dilengkapi [Dockerfile](Dockerfile) dan [docker-compose.yaml](docker-compose.yaml):
1. Buat resource **Docker Compose** baru di Coolify dari repository ini.
2. Isi Environment Variables berdasarkan [`.env.example`](.env.example):
   - Wajib: `JWT_SECRET` (acak min. 32 karakter, mis. `openssl rand -hex 32`) dan `DB_PASSWORD`.
   - Keamanan produksi: `PAYMENT_WEBHOOK_SECRET`, `HIKVISION_WEBHOOK_SECRET`, `CORS_ORIGIN` (opsional, kosongkan untuk same-origin).
   - Notifikasi Telegram: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (isi dengan bot token dari @BotFather dan chat ID tujuan).
   - Feature flags produksi: `ALLOW_DEMO_LOGIN=false`, `ALLOW_PAYMENT_SIMULATION=false`, `ALLOW_MEMORY_FALLBACK=false`.
3. Arahkan domain service `app` ke port `5050` lalu Deploy.

---

## 🗄️ Konfigurasi Database MySQL / MariaDB

Runtime backend menggunakan **MySQL / MariaDB** (`mysql2`):
- Skema & data awal aktif: [`database/patrabooking_phpmyadmin.sql`](database/patrabooking_phpmyadmin.sql)
- Referensi PostgreSQL: [`database/schema.sql`](database/schema.sql) dan [`database/seed.sql`](database/seed.sql)

Untuk MySQL lokal:
1. Buat database dan impor skema:
   ```bash
   mysql -u root -p < database/patrabooking_phpmyadmin.sql
   ```
2. Sesuaikan `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` pada `backend/.env`.
3. Jika MySQL belum tersedia pada mode development, set `ALLOW_MEMORY_FALLBACK=true` (atau `DB_TYPE=memory`). Di mode `production`, aplikasi akan gagal start (*fail-fast*) apabila MySQL tidak tersambung dan `ALLOW_MEMORY_FALLBACK` tidak diaktifkan secara eksplisit.

---

## 🔑 Akun Seed Awal (Khusus Development)

| Role | Email | Password Default | Hak Akses |
|---|---|---|---|
| **👑 Super Admin** | `superadmin@patrabooking.com` | `admin123` | Akses Penuh: Master Lapangan, Laporan Keuangan, Staf, Live Gate Logs |
| **👔 Admin Kasir** | `admin@patrabooking.com` | `admin123` | POS Walk-in On-site, Cetak Tiket, Jadwal Harian, Member |
| **🏸 Customer** | `budi@gmail.com` | `admin123` | Pemesanan & Tiket Milik Sendiri |

> **Penting untuk Produksi:** Segera ganti password akun seed di atas dan pastikan `ALLOW_DEMO_LOGIN=false` serta `ALLOW_PAYMENT_SIMULATION=false`.
