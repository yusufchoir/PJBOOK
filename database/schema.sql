-- =============================================================================
-- PATRABOOKING DATABASE SCHEMA (PostgreSQL)
-- Platform Pemesanan Lapangan Olahraga & IoT Access Control
-- =============================================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables (with foreign keys cascade)
DROP TABLE IF EXISTS iot_access_logs CASCADE;
DROP TABLE IF EXISTS access_tickets CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS members CASCADE;
DROP TABLE IF EXISTS iot_devices CASCADE;
DROP TABLE IF EXISTS courts CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;

-- -----------------------------------------------------------------------------
-- 1. USERS TABLE (Role-Based Access Control: SUPER_ADMIN, ADMIN, CUSTOMER)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER')),
    phone VARCHAR(30),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- -----------------------------------------------------------------------------
-- 2. COURTS TABLE (Master Data Lapangan Olahraga)
-- -----------------------------------------------------------------------------
CREATE TABLE courts (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'Bulutangkis', 'Futsal', 'Tenis', 'Basket'
    hourly_rate NUMERIC(12, 2) NOT NULL,
    open_time TIME NOT NULL DEFAULT '07:00:00',
    close_time TIME NOT NULL DEFAULT '23:00:00',
    iot_device_id VARCHAR(50),
    description TEXT,
    image_url TEXT,
    images JSONB,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'INACTIVE')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_courts_category ON courts(category);
CREATE INDEX idx_courts_status ON courts(status);

-- -----------------------------------------------------------------------------
-- 3. IOT DEVICES TABLE (Mesin Access Control: Hikvision DS-K1T342MFX Series)
-- -----------------------------------------------------------------------------
CREATE TABLE iot_devices (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'IOT-GATE-BADM-01'
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100) NOT NULL,
    court_id INTEGER REFERENCES courts(id) ON DELETE SET NULL,
    device_type VARCHAR(50) NOT NULL DEFAULT 'HIKVISION_DS-K1T342MFX', -- 'HIKVISION_DS-K1T342MFX'
    model VARCHAR(50) DEFAULT 'DS-K1T342MFX',
    api_key VARCHAR(100) NOT NULL, -- Password ISAPI Digest Auth / Device Webhook Key
    isapi_username VARCHAR(50) DEFAULT 'admin',
    isapi_port INTEGER DEFAULT 80,
    door_no INTEGER DEFAULT 1,
    relay_pin INTEGER DEFAULT 1,
    relay_active_low BOOLEAN DEFAULT TRUE,
    relay_duration_ms INTEGER DEFAULT 5000,
    status VARCHAR(20) DEFAULT 'ONLINE' CHECK (status IN ('ONLINE', 'OFFLINE', 'ERROR')),
    last_heartbeat TIMESTAMP WITH TIME ZONE,
    firmware_version VARCHAR(40) DEFAULT 'V3.2.30_build230912',
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 4. BOOKINGS TABLE (Transaksi Reservasi Lapangan)
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'PB-20261028-001'
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(30) NOT NULL,
    customer_email VARCHAR(150),
    court_id INTEGER NOT NULL REFERENCES courts(id) ON DELETE RESTRICT,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_hours NUMERIC(3, 1) NOT NULL,
    booking_source VARCHAR(20) DEFAULT 'ONLINE' CHECK (booking_source IN ('ONLINE', 'WALK_IN')),
    total_price NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'EXPIRED')),
    created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bookings_date ON bookings(booking_date);
CREATE INDEX idx_bookings_court_date ON bookings(court_id, booking_date);
CREATE INDEX idx_bookings_status ON bookings(status);

-- -----------------------------------------------------------------------------
-- 5. PAYMENTS TABLE (Pembayaran Otomatis & Webhook)
-- -----------------------------------------------------------------------------
CREATE TABLE payments (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'PAY-20261028-001'
    booking_id VARCHAR(50) NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    payment_method VARCHAR(30) DEFAULT 'AUTO_PAYMENT',
    va_bank VARCHAR(20) NOT NULL, -- 'AUTO', 'KASIR_ONSITE'
    va_number VARCHAR(30) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    expired_at TIMESTAMP WITH TIME ZONE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'PAID', 'EXPIRED', 'FAILED')),
    gateway_transaction_id VARCHAR(100),
    raw_webhook_response JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_va_number ON payments(va_number);
CREATE INDEX idx_payments_status ON payments(status);

-- -----------------------------------------------------------------------------
-- 6. ACCESS TICKETS TABLE (QR Code & PIN 6 Digit untuk IoT Door Lock)
-- -----------------------------------------------------------------------------
CREATE TABLE access_tickets (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'TCK-20261028-001'
    booking_id VARCHAR(50) NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    court_id INTEGER NOT NULL REFERENCES courts(id) ON DELETE RESTRICT,
    qr_token VARCHAR(255) UNIQUE NOT NULL, -- Token unik terenkripsi untuk QR Scanner
    pin_code VARCHAR(6) NOT NULL,          -- PIN 6 digit unik untuk Keypad
    valid_from TIMESTAMP WITH TIME ZONE NOT NULL,  -- e.g. 15 menit sebelum start_time
    valid_until TIMESTAMP WITH TIME ZONE NOT NULL, -- e.g. 10 menit setelah end_time
    is_active BOOLEAN DEFAULT TRUE,
    access_count INTEGER DEFAULT 0,
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    telegram_sent BOOLEAN DEFAULT FALSE,
    telegram_sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tickets_pin ON access_tickets(pin_code);
CREATE INDEX idx_tickets_qr ON access_tickets(qr_token);
CREATE INDEX idx_tickets_validity ON access_tickets(valid_from, valid_until, is_active);

-- -----------------------------------------------------------------------------
-- 7. IOT ACCESS LOGS TABLE (Audit Trail Scan QR & Input PIN Pintu Pintu)
-- -----------------------------------------------------------------------------
CREATE TABLE iot_access_logs (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(50) NOT NULL,
    booking_id VARCHAR(50),
    ticket_id VARCHAR(50),
    access_method VARCHAR(20) NOT NULL CHECK (access_method IN ('QR_CODE', 'PIN', 'MANUAL_OVERRIDE')),
    credential_used VARCHAR(100), -- Masked QR / PIN for audit
    status VARCHAR(20) NOT NULL CHECK (status IN ('GRANTED', 'DENIED')),
    denial_reason VARCHAR(150),
    relay_triggered BOOLEAN DEFAULT FALSE,
    customer_name VARCHAR(100),
    court_name VARCHAR(100),
    raw_payload JSONB,
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_iot_logs_time ON iot_access_logs(accessed_at DESC);
CREATE INDEX idx_iot_logs_device ON iot_access_logs(device_id);
CREATE INDEX idx_iot_logs_status ON iot_access_logs(status);

-- -----------------------------------------------------------------------------
-- 8. MEMBERS TABLE (Peserta Member Berlangganan Bulanan & Harga Flat Tetap)
-- -----------------------------------------------------------------------------
CREATE TABLE members (
    id SERIAL PRIMARY KEY,
    member_code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(150),
    package_name VARCHAR(100) NOT NULL DEFAULT 'Member Padel Bulanan (Fixed Rate)',
    monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 850000.00,
    court_id INTEGER REFERENCES courts(id) ON DELETE SET NULL DEFAULT 1,
    pin_code VARCHAR(10) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'PENDING')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_members_code ON members(member_code);
CREATE INDEX idx_members_phone ON members(phone);
CREATE INDEX idx_members_status ON members(status);

-- -----------------------------------------------------------------------------
-- 9. SYSTEM SETTINGS TABLE (Pengaturan Master & Operasional)
-- -----------------------------------------------------------------------------
CREATE TABLE system_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
