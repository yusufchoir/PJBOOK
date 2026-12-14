# PatraBooking - Arsitektur RESTful API & IoT Specification

Dokumentasi spesifikasi lengkap API backend PatraBooking yang menggunakan Node.js/Express, terintegrasi dengan Payment Gateway Virtual Account (VA) dan Perangkat Keras Access Control IoT (QR Code & PIN 6 Digit).

---

## 1. Authentication & RBAC (`/api/auth`)

### 1.1 Login Pengguna
- **Method & URL**: `POST /api/auth/login`
- **Akses**: Public
- **Request Body**:
  ```json
  {
    "email": "superadmin@patrabooking.com",
    "password": "admin123"
  }
  ```
- **Response Success (200 OK)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 1,
      "name": "Super Admin Patra",
      "email": "superadmin@patrabooking.com",
      "role": "SUPER_ADMIN",
      "phone": "+628119876543"
    }
  }
  ```

### 1.2 Get Current User
- **Method & URL**: `GET /api/auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**: Info profil user yang sedang aktif.

---

## 2. Modul Master Lapangan (`/api/courts`)

### 2.1 Ambil Daftar Lapangan & Status
- **Method & URL**: `GET /api/courts`
- **Akses**: Public / Admin
- **Query Params**: `?category=Bulutangkis&date=2026-10-28`
- **Response**: List lapangan beserta jam buka, tarif per jam, dan status ketersediaan.

### 2.2 Ambil Ketersediaan Jam Lapangan
- **Method & URL**: `GET /api/courts/:id/slots?date=YYYY-MM-DD`
- **Akses**: Public
- **Response**:
  ```json
  {
    "court_id": 1,
    "date": "2026-10-28",
    "hourly_rate": 65000,
    "slots": [
      { "time": "08:00", "is_available": true },
      { "time": "09:00", "is_available": false, "booking_id": "PB-20261028-003" },
      { "time": "14:00", "is_available": false, "booking_id": "PB-20261028-001" },
      { "time": "15:00", "is_available": false, "booking_id": "PB-20261028-001" },
      { "time": "16:00", "is_available": true }
    ]
  }
  ```

### 2.3 Tambah & Edit Lapangan (Super Admin Only)
- **Method & URL**: `POST /api/courts` & `PUT /api/courts/:id`
- **Headers**: `Authorization: Bearer <SUPER_ADMIN_TOKEN>`
- **Request Body**:
  ```json
  {
    "code": "BADM-03",
    "name": "Lapangan Badminton C (Karpet Li-Ning)",
    "category": "Bulutangkis",
    "hourly_rate": 70000,
    "open_time": "07:00:00",
    "close_time": "23:00:00",
    "iot_device_id": "IOT-GATE-BADM-03",
    "description": "Lantai Li-Ning standar internasional"
  }
  ```

---

## 3. Modul Pelanggan & Pemesanan (`/api/bookings`)

### 3.1 Buat Pemesanan Baru (Online Booking)
- **Method & URL**: `POST /api/bookings`
- **Akses**: Public
- **Request Body**:
  ```json
  {
    "customer_name": "Rian Ardianto",
    "customer_phone": "081234567890",
    "customer_email": "rian@gmail.com",
    "court_id": 1,
    "booking_date": "2026-10-28",
    "start_time": "19:00",
    "duration_hours": 2,
    "va_bank": "BCA"
  }
  ```
- **Response Success (201 Created)**:
  ```json
  {
    "success": true,
    "booking": {
      "id": "PB-20261028-004",
      "court_id": 1,
      "court_name": "Lapangan Badminton A (Vinyl Yonex)",
      "booking_date": "2026-10-28",
      "start_time": "19:00:00",
      "end_time": "21:00:00",
      "duration_hours": 2,
      "total_price": 130000,
      "status": "PENDING"
    },
    "payment": {
      "payment_id": "PAY-20261028-004",
      "va_bank": "BCA",
      "va_number": "8801298123456799",
      "amount": 130000,
      "expired_at": "2026-10-28T14:55:00Z"
    }
  }
  ```

### 3.2 Walk-in Booking (On-site oleh Resepsionis / Admin)
- **Method & URL**: `POST /api/bookings/walk-in`
- **Akses**: Admin / Super Admin
- **Request Body**:
  ```json
  {
    "customer_name": "Bapak Suryo (Walk-in)",
    "customer_phone": "081199887766",
    "court_id": 2,
    "booking_date": "2026-10-28",
    "start_time": "15:00",
    "duration_hours": 1,
    "payment_method": "CASH_OR_EDC",
    "auto_confirm": true
  }
  ```
- **Response**: Langsung mengembalikan status `CONFIRMED` dan tiket akses (QR + PIN) untuk langsung dicetak di tempat.

### 3.3 Ambil Detail Booking & E-Tiket
- **Method & URL**: `GET /api/bookings/:id`
- **Response**: Data booking lengkap beserta status payment dan e-tiket akses (QR code & PIN) jika telah lunas.

---

## 4. Modul Pembayaran & Webhook (`/api/payments`)

### 4.1 Webhook Payment Gateway Virtual Account
- **Method & URL**: `POST /api/payments/webhook`
- **Akses**: Public (Diverifikasi menggunakan Signature Key Gateway)
- **Request Body**:
  ```json
  {
    "event": "payment.success",
    "va_number": "8801298123456789",
    "transaction_id": "TRX-BCA-987123981",
    "amount": 130000,
    "status": "SETTLEMENT",
    "paid_at": "2026-10-28T14:25:00Z"
  }
  ```
- **Sistem Otomatis**:
  1. Mengubah status pembayaran menjadi `PAID`.
  2. Mengubah status booking menjadi `CONFIRMED`.
  3. Membangkitkan Tiket Akses unik: QR Code Token & PIN 6 Digit.
  4. Memicu notifikasi WhatsApp Gateway ke nomor pelanggan.

### 4.2 Endpoint Simulator Bayar (Untuk Demo & Testing)
- **Method & URL**: `POST /api/payments/:payment_id/simulate-pay`
- **Response**: Menyimulasikan pelunasan secara instan tanpa perlu akun perbankan asli.

---

## 5. Integrasi Hardware IoT & Kontrol Akses Pintu Hikvision DS-K1T342MFX (`/api/iot`)

Endpoint middleware & ISAPI yang terhubung dengan terminal Access Control **Hikvision DS-K1T342MFX** (MinMoe Value Series Face / Mifare / Fingerprint / QR Code & PIN).

### 5.1 Webhook Native HTTP Listening Hikvision DS-K1T342MFX
- **Method & URL**: `POST /api/iot/hikvision/event`
- **Akses**: Dikonfigurasi pada menu **Network -> Advanced Settings -> HTTP Listening** di Web GUI Hikvision DS-K1T342MFX.
- **Request Body (`AccessControllerEvent`)**:
  ```json
  {
    "ipAddress": "192.168.1.101",
    "eventType": "AccessControllerEvent",
    "AccessControllerEvent": {
      "deviceName": "IOT-GATE-BADM-01",
      "subEventType": 1,
      "cardNo": "PATRA-BADM01-TCK98217",
      "currentVerifyMode": "cardOrPw"
    }
  }
  ```

### 5.2 Validasi Akses Pintu (QR Code / PIN)
- **Method & URL**: `POST /api/iot/access/validate`
- **Headers**:
  - `X-Device-Id`: `IOT-GATE-BADM-01`
  - `X-Device-Key`: `patra_sec_badm01_key_8899`
- **Request Body (Contoh 1: Scan QR di Kamera DS-K1T342MFX)**:
  ```json
  {
    "device_id": "IOT-GATE-BADM-01",
    "access_method": "QR_CODE",
    "credential": "PATRA-BADM01-TCK98217"
  }
  ```
- **Request Body (Contoh 2: Ketik PIN 6 Digit di Layar Sentuh DS-K1T342MFX)**:
  ```json
  {
    "device_id": "IOT-GATE-BADM-01",
    "access_method": "PIN",
    "credential": "829145"
  }
  ```
- **Response Sukses (Akses Diterima & Trigger ISAPI Door 1 - 200 OK)**:
  ```json
  {
    "status": "GRANTED",
    "relay_trigger": true,
    "open_duration_ms": 5000,
    "device_model": "DS-K1T342MFX",
    "message": "Akses Diterima di Hikvision DS-K1T342MFX! Selamat bermain, Ahmad Dhani.",
    "customer_name": "Ahmad Dhani",
    "court_name": "Lapangan Badminton A (Vinyl Yonex)",
    "booking_id": "PB-20261028-001",
    "valid_until": "2026-10-28T16:10:00Z"
  }
  ```

### 5.3 Remote Open / Close Door via ISAPI (`DS-K1T342MFX`)
- **Method & URL**: `POST /api/iot/hikvision/remote-door`
- **Request Body**:
  ```json
  {
    "device_id": "IOT-GATE-BADM-01",
    "command": "open"
  }
  ```
- **Keterangan**: Mengirim perintah XML `<RemoteControlDoor><cmd>open</cmd></RemoteControlDoor>` ke `PUT http://<HIKVISION_IP>/ISAPI/AccessControl/RemoteControl/door/1` dengan HTTP Digest Auth.

### 5.4 Provisioning / Sinkronisasi Tiket ke Memori DS-K1T342MFX via ISAPI
- **Method & URL**: `POST /api/iot/hikvision/sync-ticket`
- **Request Body**: `{ "booking_id": "PB-20261028-001" }`
- **Keterangan**: Mendorong data User + masa aktif (`Valid.beginTime` & `Valid.endTime`) + PIN (`password`) + QR Code (`CardNo`) ke `PUT /ISAPI/AccessControl/UserInfo/SetUp?format=json` dan `PUT /ISAPI/AccessControl/CardInfo/SetUp?format=json`.

### 5.5 Live IoT Access Logs
- **Method & URL**: `GET /api/iot/logs?limit=50`
- **Akses**: Super Admin

---

## 6. Modul Reporting & Analytics (`/api/reports`)

### 6.1 Ringkasan Dashboard Eksekutif
- **Method & URL**: `GET /api/reports/dashboard-stats`
- **Akses**: Super Admin
- **Response**: Pendapatan hari ini, tingkat okupansi %, booking aktif, grafik revenue 7 hari.

### 6.2 Ekspor Laporan Bisnis
- **Method & URL**: `GET /api/reports/export?period=daily|weekly|monthly|yearly&format=json|csv`
- **Akses**: Super Admin
- **Mendukung**: Laporan Harian, Laporan Mingguan, Laporan Bulanan, Laporan Tahunan.
