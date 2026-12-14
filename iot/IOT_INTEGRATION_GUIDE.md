# Panduan Integrasi Hardware IoT - Hikvision DS-K1T342MFX Access Control

Dokumen ini menjelaskan integrasi perangkat keras **Hikvision DS-K1T342MFX (MinMoe Value Series Face / Mifare Card / Fingerprint / QR Code & PIN Terminal)** dengan backend **PatraBooking** menggunakan protokol resmi **Hikvision ISAPI (HTTP Digest Auth)** dan **HTTP Listening (Event Webhook)**.

---

## 1. Spesifikasi & Kapabilitas Hikvision DS-K1T342MFX

Perangkat yang digunakan pada seluruh gerbang lapangan **PatraBooking** adalah **Hikvision DS-K1T342MFX** (bukan mikrokontroler ESP32 rakitan):
- **Layar & Kamera**: Layar sentuh kapasitif 4.3 inci + Kamera Wide-Angle 2 MP Dual-Lens.
- **Metode Akses Pelanggan**:
  1. **Scan QR Code Tiket**: Menggunakan kamera depan DS-K1T342MFX (atau QR Scanner RS-485 eksternal seri DS-K1109DKFB-QR).
  2. **Input PIN 6 Digit**: Melalui **Virtual Touch Keypad** di layar sentuh 4.3" DS-K1T342MFX.
  3. **Kartu Mifare (`M`) / Sidik Jari (`F`) / Wajah**: Untuk akses cepat staf/petugas lapangan.
- **Protokol Komunikasi**:
  - **ISAPI Push (Auto-Provisioning)**: Saat pelanggan lunas membayar Virtual Account atau melakukan Walk-in POS, backend otomatis mendaftarkan User, masa berlaku jadwal booking (`Valid.beginTime` s/d `Valid.endTime`), `qr_token` (sebagai `CardNo`), dan `pin_code` (sebagai `password` & `CardNo`) ke memori internal DS-K1T342MFX.
  - **HTTP Listening (Real-time Event Webhook)**: Setiap aktivitas scan QR / ketik PIN dikirim oleh DS-K1T342MFX ke endpoint `/api/iot/hikvision/event` untuk validasi waktu nyata, pencatatan audit log di Dashboard Super Admin, serta pemicuan relay pintu via `PUT /ISAPI/AccessControl/RemoteControl/door/1`.

---

## 2. Arsitektur Integrasi Hikvision DS-K1T342MFX

```
  +-------------------------------------------------------------------+
  |  SAAT PEMBAYARAN VA LUNAS / WALK-IN POS TERKONFIRMASI             |
  |  Backend PatraBooking -> ISAPI HTTP Digest Auth ke DS-K1T342MFX   |
  |  1. PUT /ISAPI/AccessControl/UserInfo/SetUp?format=json           |
  |     (Set Nama, PIN 6 Digit, Valid.beginTime & Valid.endTime)      |
  |  2. PUT /ISAPI/AccessControl/CardInfo/SetUp?format=json           |
  |     (Set CardNo = QR Token & PIN 6 Digit)                         |
  +-------------------------------------------------------------------+
                                   |
                                   v
  +-----------------------+                 +-------------------------+
  |  Pelanggan Scan QR    |      atau       |  Pelanggan Ketik PIN    |
  |  di Kamera 2MP        |                 |  6 Digit di Layar 4.3"  |
  +-----------+-----------+                 +------------+------------+
              |                                          |
              +--------------------+---------------------+
                                   |
                                   v
              +------------------------------------------+
              |     Terminal Hikvision DS-K1T342MFX      |
              |     (IP: 192.168.1.101 s/d .105)         |
              +--------------------+---------------------+
                                   |
        +--------------------------+--------------------------+
        | Validasi Lokal (ISAPI)   | HTTP Listening Webhook   |
        | sesuai Jadwal Booking    | POST /api/iot/hikvision/event
        v                          v                          |
  +------------------------------------------+                |
  | PatraBooking Backend (Node.js / Express) | <--------------+
  | - Verifikasi Jadwal & Lapangan           |
  | - Catat ke Tabel iot_access_logs         |
  | - Trigger ISAPI RemoteControl/door/1     |
  +--------------------+---------------------+
                       |
        +--------------+--------------+
        | Status GRANTED              | Status DENIED
        v                             v
+---------------------------+  +------------------------------+
| Relay Lock Pintu Terbuka  |  | Voice Prompt: "Access Denied"|
| (COM-NO/NC selama 5-7 dtk)|  | Indikator Merah di Layar 4.3"|
| Voice Prompt: "Thank You" |  | Pintu Tetap Terkunci         |
+---------------------------+  +------------------------------+
```

---

## 3. Skema Pengkabelan (Wiring) Terminal Hikvision DS-K1T342MFX

Pada bagian belakang unit **Hikvision DS-K1T342MFX**, hubungkan konektor kabel soket *Power & Door Lock Control* sebagai berikut:

| Pin Konektor DS-K1T342MFX | Warna Kabel Standar | Hubungkan Ke Komponen Pintu | Keterangan Fungsi |
|---|---|---|---|
| **+12V** & **GND** | Merah & Hitam | Adaptor / PSU Access Control DC 12V 3A | Catu daya utama unit DS-K1T342MFX |
| **COM** (Door Lock) | Putih / Ungu | **+12V DC** dari Power Supply | Common terminal relay internal Door 1 |
| **NC** (Normally Closed) | Kuning | **+ (Positif) EM-Lock / Magnetic Lock** | Fail-Safe Lock (terkunci saat dialiri arus, terbuka saat relay aktif) |
| **NO** (Normally Open) | Oranye | **+ (Positif) Dropbolt / Turnstile Trigger** | Fail-Secure / Dry Contact Trigger untuk Tripod Turnstile |
| **GND** (Lock Power) | Hitam | **- (Negatif) EM-Lock / Solenoid + Dioda 1N4007** | Pasang dioda flyback `1N4007` paralel pada EM-Lock |
| **BUTTON** & **GND** | Hijau & Hitam | Push Button Exit (No-Touch Exit Switch) | Tombol keluar dari dalam area lapangan |
| **SENSOR** & **GND** | Biru & Hitam | Magnetic Door Contact Sensor | Deteksi status pintu tertutup/terbuka |
| **RS-485+ / RS-485-** | Kuning / Biru | *(Opsional)* External QR Reader DS-K1109DKFB-QR | Jika menggunakan reader tambahan di sisi dalam pintu |
| **RJ45 LAN Port** | Kabel UTP Cat6 | Switch LAN Lokal (VLAN IoT `192.168.1.x`) | Koneksi jaringan ke Server Backend PatraBooking |

---

## 4. Langkah Konfigurasi Web GUI Hikvision DS-K1T342MFX

1. **Aktivasi & Pengaturan IP via SADP Tool / Browser**:
   - Hubungkan DS-K1T342MFX ke jaringan LAN dan atur IP statis sesuai lapangan:
     - `IOT-GATE-BADM-01`: `192.168.1.101`
     - `IOT-GATE-BADM-02`: `192.168.1.102`
     - `IOT-GATE-FUTS-01`: `192.168.1.103`
     - `IOT-GATE-TENS-01`: `192.168.1.104`
     - `IOT-GATE-BASK-01`: `192.168.1.105`
2. **Aktifkan Pemindaian QR Code Kamera & Keypad PIN**:
   - Buka browser ke `http://192.168.1.101` dan login sebagai `admin`.
   - Masuk ke menu **Access Control** -> **Terminal Parameters** / **QR Code**:
     - Aktifkan **Enable QR Code** (Camera QR Code Recognition = **ON**).
   - Masuk ke menu **Access Control** -> **Door Parameters**:
     - **Open Duration**: `5` detik (atau `7` detik untuk pintu Futsal).
     - **Authentication Mode**: Pilih **Card or Face or Fingerprint or Password (PIN)** agar pelanggan bebas memilih scan QR Code (dibaca sebagai `CardNo`) atau ketik PIN 6 digit di layar sentuh.
3. **Konfigurasi HTTP Listening (Event Webhook ke Backend PatraBooking)**:
   - Masuk ke menu **Network** -> **Advanced Settings** -> **HTTP Listening** (atau melalui iVMS-4200 -> *Event Center / Alarm Host*):
     - **Server IP / Host**: `<IP_SERVER_PATRABOOKING>` (contoh: `192.168.1.10`)
     - **Port**: `5000`
     - **URL**: `/api/iot/hikvision/event`
     - **Protocol Type**: `HTTP`
     - Klik **Save**.

---

## 5. Endpoint API Backend untuk Hikvision DS-K1T342MFX

| Method | Endpoint | Kegunaan |
|---|---|---|
| `POST` | `/api/iot/hikvision/event` | Menerima webhook `AccessControllerEvent` asli dari HTTP Listening Hikvision DS-K1T342MFX |
| `POST` | `/api/iot/access/validate` | Endpoint validasi langsung (mendukung format JSON standar maupun payload Hikvision) |
| `POST` | `/api/iot/hikvision/remote-door` | Membuka / mengunci pintu jarak jauh via ISAPI `PUT /ISAPI/AccessControl/RemoteControl/door/1` |
| `POST` | `/api/iot/hikvision/sync-ticket` | Menyinkronkan ulang tiket (`UserInfo` + `CardInfo` + Jadwal Valid) ke unit DS-K1T342MFX |
| `GET` | `/api/iot/devices` | Menampilkan status seluruh unit Hikvision DS-K1T342MFX |
| `GET` | `/api/iot/logs` | Menampilkan audit trail akses pintu secara real-time untuk Super Admin |
