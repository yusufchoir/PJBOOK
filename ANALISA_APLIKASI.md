# Analisa Aplikasi: PatraBooking (PJBOOK)

## 1. Ringkasan
**PatraBooking** adalah platform **pemesanan lapangan olahraga** (Bulutangkis, Futsal, Tenis, Basket) yang terintegrasi dengan **kontrol akses pintu IoT** (terminal **Hikvision DS-K1T342MFX**). Setelah pelanggan membayar via **Virtual Account (VA)**, sistem menerbitkan **e-tiket berupa QR Code dan PIN 6 digit**. Tiket hanya valid pada jam booking (−15 menit s/d +10 menit) dan otomatis disinkronkan ke terminal pintu lewat **ISAPI**.

Nama brand di UI/mobile: **PJBOOK / PJBooking**. Project dimulai dari prompt di `patrabooking.txt` (permintaan membuat ERD, API, dan boilerplate).

## 2. Komponen

| Folder | Isi | Teknologi |
|---|---|---|
| `backend/` | REST API (port 5050), sekaligus menyajikan build frontend (single port) | Node.js, Express 4, JWT, bcryptjs, `mysql2`, `pg`, `qrcode`, `uuid` |
| `frontend/` | Web SPA: booking pelanggan, dashboard Admin/Super Admin, simulator pintu IoT, login, tampilan mobile (`PJBookMobileApp.jsx`) | React 18, Vite 6, lucide-react (tanpa router/UI library) |
| `mobile-pjbook/` | Aplikasi mobile (satu file `App.js`, ~350 baris) | Expo 52 / React Native 0.76 |
| `database/` | `schema.sql` (PostgreSQL), `patrabooking_phpmyadmin.sql` (MySQL), `seed.sql`, `seed_dates.js`, `erd_diagram.md` | PostgreSQL / MySQL |
| `iot/` | Script provisioning ISAPI + panduan wiring/setup Hikvision | Node.js |
| Root | `README.md`, `API_SPECIFICATION.md`, `package.json` (script workspace) | – |

Ukuran kode: ± 13 ribu baris. File terbesar: `SuperAdminDashboard.jsx` (±4.900 baris), `PJBookMobileApp.jsx` (±1.400), `AdminDashboard.jsx` (±1.100), `db/index.js` (±950).

## 3. Arsitektur

```mermaid
flowchart LR
  C[Pelanggan Web/Mobile] --> API
  A[Admin / Super Admin] --> API
  API[Express API :5050] --> DB[(MySQL / In-memory fallback)]
  API -->|ISAPI Digest Auth| HK[Hikvision DS-K1T342MFX]
  HK -->|Webhook event| API
  API --> WA[WhatsApp simulasi]
  API --> VA[Payment VA simulasi]
```

Pola backend: `routes → controllers → services → db` (repository pattern di `db/index.js`).
Database: **MySQL (phpMyAdmin)** aktif lewat `.env` (`DB_TYPE=mysql`); bila koneksi gagal, otomatis memakai **penyimpanan in-memory** dengan data seed (`mockSeed.js`). Perhatikan: README masih menyebut PostgreSQL, sedangkan kode runtime memakai MySQL.

## 4. Model Data (8 tabel pada `schema.sql`)
`users`, `courts`, `iot_devices`, `bookings`, `payments`, `access_tickets`, `iot_access_logs`, `system_settings`. Di kode juga ada entitas **members** (keanggotaan) yang tidak ada di `schema.sql` PostgreSQL.

## 5. API (prefix `/api`)
- **auth**: `POST /login`, `/register`, `/google`; `GET /me`
- **courts**: CRUD (tulis = SUPER_ADMIN), `GET /:id/slots`, `POST /upload-images`
- **bookings**: `POST /` (publik), `POST /walk-in` (ADMIN+), `GET /` (ADMIN+), `GET /:id`
- **payments**: `POST /webhook`, `POST /:id/simulate(-pay)`, `GET /:id`
- **iot**: `POST /access/validate`, `/hikvision/event`, `/hikvision/remote-door`, `/hikvision/sync-ticket`, `/heartbeat`; `GET /devices`, `/logs` (SUPER_ADMIN)
- **reports**: `GET /dashboard-stats`, `/export` (SUPER_ADMIN)
- **users**: CRUD staf (SUPER_ADMIN)
- **members**: CRUD + `POST /:id/renew`
- Lain: `GET /api/status`, `/api/dev-reload`, `/uploads` (statis), SPA fallback.

## 6. Alur Utama
1. Pelanggan memilih lapangan & slot → sistem cek bentrok jadwal → booking dibuat (status pending).
2. Sistem membuat VA (bank BCA/Mandiri/BNI/BRI, kedaluwarsa 30 menit).
3. Pembayaran lunas (webhook bank / tombol simulasi) → tiket QR + PIN dibuat, notifikasi WhatsApp (simulasi) dikirim.
4. Tiket (user, masa berlaku, QR sebagai `CardNo`, PIN sebagai `password`) di-push ke terminal Hikvision.
5. Di pintu: scan QR/ketik PIN → terminal mengirim event atau memanggil `/iot/access/validate` → bila valid, relay dibuka 5–7 detik; semua kejadian dicatat di `iot_access_logs`.

## 7. Role (RBAC)
- **Pelanggan**: booking & bayar (juga ada login/register/Google).
- **ADMIN** (resepsionis): booking walk-in, jadwal harian, cetak tiket, kelola member.
- **SUPER_ADMIN**: semua akses, master lapangan, staf, laporan (harian/mingguan/bulanan/tahunan, ekspor Excel/CSV/PDF), log IoT.

## 8. Temuan & Risiko

> [!WARNING]
> **Kredensial & rahasia di repo**: `backend/.env` berisi `JWT_SECRET` lemah/terlihat dan password terminal Hikvision (`HIKVISION_PASSWORD`) serta IP perangkat. Pastikan `.env` tidak masuk git, ganti password/secret, dan jangan sebarkan folder ini apa adanya.

- **Endpoint tanpa autentikasi**: `POST /api/bookings`, `GET /api/bookings/:id`, `/api/payments/:id/simulate-pay`, `/api/iot/hikvision/remote-door`, `/hikvision/sync-ticket`, `/iot/devices` terbuka. **`remote-door` publik berarti siapa pun berpotensi membuka pintu fisik**; endpoint simulasi pembayaran publik memungkinkan bayar palsu. Perlu auth/pembatasan sebelum produksi.
- **Webhook belum diverifikasi**: `/payments/webhook` dan `/iot/hikvision/event` perlu signature/secret/IP allowlist.
- **Akun demo** (`admin123`) dan tombol quick-login demo harus dihapus di produksi.
- **Body limit 50 MB** dan CORS perlu dicek (potensi penyalahgunaan).
- **Inkonsistensi dokumentasi**: README menyebut PostgreSQL dan path Windows (`d:/TOMI/...`); kode memakai MySQL. Skema `schema.sql` belum memuat tabel members.
- **Fallback in-memory diam-diam**: bila MySQL gagal, data hilang saat restart tanpa peringatan jelas ke pengguna.
- **Pemeliharaan**: `SuperAdminDashboard.jsx` ±4.900 baris dalam satu file; perlu dipecah. Tidak ada test otomatis. Script `inspect_*.js` / `get_latest_fail.js` di `backend/` adalah alat debug sementara.
- Pembayaran VA dan WhatsApp masih **simulasi**, belum terhubung ke payment gateway/WA gateway nyata. `frontend/dist` dan `node_modules` ikut tersimpan di folder.

## 9. Cara Menjalankan
```bash
cd backend && npm install && node src/server.js   # http://localhost:5050
cd frontend && npm install && npm run dev          # dev: http://localhost:3000
cd mobile-pjbook && npm install && npx expo start  # mobile
```
Siapkan database MySQL `patrabooking` dari `database/patrabooking_phpmyadmin.sql` (atau biarkan memakai fallback in-memory). Akun demo: `superadmin@patrabooking.com` / `admin@patrabooking.com` (password `admin123`).

## 10. Kesimpulan
Aplikasi sudah **fungsional sebagai prototipe/demo lengkap** (web, mobile, backend, integrasi hardware). Untuk produksi, prioritasnya adalah mengamankan endpoint IoT/pembayaran, mengelola rahasia, menyelaraskan database (MySQL vs PostgreSQL), mengintegrasikan gateway pembayaran dan WhatsApp sungguhan, serta menambah test dan merapikan kode.

*Catatan: analisa ini berdasarkan struktur, konfigurasi, rute, dan dokumentasi; sebagian logika di dalam controller/service tidak ditelaah baris per baris.*
