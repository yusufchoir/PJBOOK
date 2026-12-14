# Entity Relationship Diagram (ERD) - PatraBooking

## Mermaid ERD Visualization

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "creates (walk-in admin)"
    COURTS ||--o{ BOOKINGS : "is reserved in"
    COURTS ||--o{ MEMBERS : "subscribed to"
    COURTS ||--o| IOT_DEVICES : "controlled by"
    BOOKINGS ||--|| PAYMENTS : "billed by"
    BOOKINGS ||--|| ACCESS_TICKETS : "generates"
    IOT_DEVICES ||--o{ IOT_ACCESS_LOGS : "logs attempt"
    ACCESS_TICKETS ||--o{ IOT_ACCESS_LOGS : "validated against"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role "SUPER_ADMIN, ADMIN, CUSTOMER"
        string phone
        boolean is_active
        timestamp created_at
    }

    COURTS {
        int id PK
        string code UK
        string name
        string category "Bulutangkis, Futsal, Tenis, Basket"
        numeric hourly_rate
        time open_time
        time close_time
        string iot_device_id
        string status "ACTIVE, MAINTENANCE, INACTIVE"
    }

    IOT_DEVICES {
        string id PK
        string name
        string location
        int court_id FK
        string device_type "HIKVISION_DS-K1T342MFX"
        string model "DS-K1T342MFX"
        string api_key
        string isapi_username
        int isapi_port
        int door_no
        int relay_duration_ms
        string status "ONLINE, OFFLINE, ERROR"
        timestamp last_heartbeat
    }

    BOOKINGS {
        string id PK
        string customer_name
        string customer_phone
        string customer_email
        int court_id FK
        date booking_date
        time start_time
        time end_time
        numeric duration_hours
        string booking_source "ONLINE, WALK_IN"
        numeric total_price
        string status "PENDING, CONFIRMED, CANCELLED, COMPLETED, EXPIRED"
        int created_by_user_id FK
    }

    PAYMENTS {
        string id PK
        string booking_id FK, UK
        string payment_method "AUTO_PAYMENT"
        string va_bank "AUTO, KASIR_ONSITE"
        string va_number
        numeric amount
        timestamp expired_at
        timestamp paid_at
        string status "UNPAID, PAID, EXPIRED, FAILED"
        string gateway_transaction_id
    }

    ACCESS_TICKETS {
        string id PK
        string booking_id FK, UK
        int court_id FK
        string qr_token UK
        string pin_code "6 Digits"
        timestamp valid_from "15 min prior"
        timestamp valid_until "10 min post"
        boolean is_active
        int access_count
        timestamp last_accessed_at
        boolean telegram_sent
    }

    IOT_ACCESS_LOGS {
        int id PK
        string device_id FK
        string booking_id FK
        string ticket_id FK
        string access_method "QR_CODE, PIN, MANUAL_OVERRIDE"
        string credential_used "Masked"
        string status "GRANTED, DENIED"
        string denial_reason
        boolean relay_triggered
        string customer_name
        string court_name
        timestamp accessed_at
    }

    MEMBERS {
        int id PK
        string member_code UK
        string name
        string phone
        string email
        string package_name
        numeric monthly_price
        int court_id FK
        string pin_code
        date start_date
        date end_date
        string status "ACTIVE, EXPIRED, PENDING"
        string notes
        timestamp created_at
    }
```

## Relasi Kunci & Aturan Bisnis

1. **Aturan Slot Waktu & Anti-Bentrok**:
   - Booking baru pada `court_id` dan `booking_date` yang sama tidak boleh overlap antara `start_time` dan `end_time` jika statusnya `CONFIRMED` atau `PENDING` (dalam masa aktif VA).
2. **Pembayaran Otomatis & Webhook**:
   - Pembayaran otomatis mengonfirmasi booking menjadi `CONFIRMED` secara instan (status payment `PAID`), menerbitkan access ticket otomatis, dan mengirim notifikasi ke Telegram. Alur webhook eksternal juga tetap didukung dengan verifikasi HMAC-SHA256.
3. **Masa Berlaku Akses IoT (QR & PIN)**:
   - `valid_from` = `booking_date + start_time - 15 menit` (grace period kedatangan).
   - `valid_until` = `booking_date + end_time + 10 menit` (grace period penyelesaian sesi).
   - Di luar jendela waktu tersebut, request scan QR atau input PIN akan ditolak oleh endpoint IoT (`status: DENIED`, `denial_reason: OUTSIDE_BOOKING_WINDOW`).
4. **Keamanan IoT**:
   - Setiap device IoT (ESP32 / Hikvision / ZKTeco) memiliki `device_id` dan `api_key` rahasia di header HTTP (`X-Device-Id` & `X-Device-Key`).
