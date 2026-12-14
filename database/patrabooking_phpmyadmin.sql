-- =============================================================================
-- PATRABOOKING DATABASE SCHEMA & DATA FOR PHPMYADMIN (MySQL / MariaDB)
-- Platform Pemesanan Lapangan Olahraga & IoT Access Control Hikvision DS-K1T342MFX
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. DROP EXISTING TABLES
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `iot_access_logs`;
DROP TABLE IF EXISTS `access_tickets`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `bookings`;
DROP TABLE IF EXISTS `members`;
DROP TABLE IF EXISTS `iot_devices`;
DROP TABLE IF EXISTS `courts`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `system_settings`;

-- -----------------------------------------------------------------------------
-- 2. USERS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('SUPER_ADMIN', 'ADMIN', 'CUSTOMER') NOT NULL DEFAULT 'CUSTOMER',
  `phone` VARCHAR(30) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. COURTS TABLE (Master Data Fasilitas Lapangan)
-- -----------------------------------------------------------------------------
CREATE TABLE `courts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(20) NOT NULL UNIQUE,
  `name` VARCHAR(120) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `hourly_rate` DECIMAL(12, 2) NOT NULL,
  `open_time` TIME NOT NULL DEFAULT '07:00:00',
  `close_time` TIME NOT NULL DEFAULT '23:00:00',
  `iot_device_id` VARCHAR(50) DEFAULT NULL,
  `description` TEXT,
  `image_url` TEXT,
  `images` JSON DEFAULT NULL,
  `status` ENUM('ACTIVE', 'MAINTENANCE', 'INACTIVE') DEFAULT 'ACTIVE',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_courts_category` (`category`),
  INDEX `idx_courts_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. IOT DEVICES TABLE (Hikvision DS-K1T342MFX Terminals)
-- -----------------------------------------------------------------------------
CREATE TABLE `iot_devices` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `location` VARCHAR(100) NOT NULL,
  `court_id` INT DEFAULT NULL,
  `device_type` VARCHAR(50) NOT NULL DEFAULT 'HIKVISION_DS-K1T342MFX',
  `model` VARCHAR(50) DEFAULT 'DS-K1T342MFX',
  `api_key` VARCHAR(100) NOT NULL,
  `isapi_username` VARCHAR(50) DEFAULT 'admin',
  `isapi_port` INT DEFAULT 80,
  `door_no` INT DEFAULT 1,
  `relay_pin` INT DEFAULT 1,
  `relay_active_low` TINYINT(1) DEFAULT 1,
  `relay_duration_ms` INT DEFAULT 5000,
  `status` ENUM('ONLINE', 'OFFLINE', 'ERROR') DEFAULT 'ONLINE',
  `last_heartbeat` DATETIME DEFAULT NULL,
  `firmware_version` VARCHAR(40) DEFAULT 'V3.2.30_build230912',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`court_id`) REFERENCES `courts`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. BOOKINGS TABLE (Data Transaksi Reservasi Lapangan)
-- -----------------------------------------------------------------------------
CREATE TABLE `bookings` (
  `id` VARCHAR(50) PRIMARY KEY,
  `customer_name` VARCHAR(100) NOT NULL,
  `customer_phone` VARCHAR(30) NOT NULL,
  `customer_email` VARCHAR(150) DEFAULT NULL,
  `court_id` INT NOT NULL,
  `booking_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `duration_hours` DECIMAL(3, 1) NOT NULL,
  `booking_source` ENUM('ONLINE', 'WALK_IN') DEFAULT 'ONLINE',
  `total_price` DECIMAL(12, 2) NOT NULL,
  `status` ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'EXPIRED') DEFAULT 'PENDING',
  `created_by_user_id` INT DEFAULT NULL,
  `notes` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_bookings_date` (`booking_date`),
  INDEX `idx_bookings_court_date` (`court_id`, `booking_date`),
  INDEX `idx_bookings_status` (`status`),
  FOREIGN KEY (`court_id`) REFERENCES `courts`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. PAYMENTS TABLE (Pembayaran Otomatis & Pembayaran Tunai Kasir)
-- -----------------------------------------------------------------------------
CREATE TABLE `payments` (
  `id` VARCHAR(50) PRIMARY KEY,
  `booking_id` VARCHAR(50) NOT NULL UNIQUE,
  `payment_method` VARCHAR(30) DEFAULT 'AUTO_PAYMENT',
  `va_bank` VARCHAR(20) DEFAULT NULL,
  `va_number` VARCHAR(30) DEFAULT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `expired_at` DATETIME NOT NULL,
  `paid_at` DATETIME DEFAULT NULL,
  `status` ENUM('UNPAID', 'PAID', 'EXPIRED', 'FAILED') DEFAULT 'UNPAID',
  `gateway_transaction_id` VARCHAR(100) DEFAULT NULL,
  `raw_webhook_response` JSON DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_payments_va_number` (`va_number`),
  INDEX `idx_payments_status` (`status`),
  FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. ACCESS TICKETS TABLE (QR Code & PIN 6 Digit Hikvision)
-- -----------------------------------------------------------------------------
CREATE TABLE `access_tickets` (
  `id` VARCHAR(50) PRIMARY KEY,
  `booking_id` VARCHAR(50) NOT NULL UNIQUE,
  `court_id` INT NOT NULL,
  `qr_token` VARCHAR(255) NOT NULL UNIQUE,
  `pin_code` VARCHAR(6) NOT NULL,
  `valid_from` DATETIME NOT NULL,
  `valid_until` DATETIME NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `access_count` INT DEFAULT 0,
  `last_accessed_at` DATETIME DEFAULT NULL,
  `telegram_sent` TINYINT(1) DEFAULT 0,
  `telegram_sent_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_tickets_pin` (`pin_code`),
  INDEX `idx_tickets_qr` (`qr_token`),
  INDEX `idx_tickets_validity` (`valid_from`, `valid_until`, `is_active`),
  FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`court_id`) REFERENCES `courts`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. IOT ACCESS LOGS TABLE (Audit Scan QR / PIN di Terminal Hikvision)
-- -----------------------------------------------------------------------------
CREATE TABLE `iot_access_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `device_id` VARCHAR(50) NOT NULL,
  `booking_id` VARCHAR(50) DEFAULT NULL,
  `ticket_id` VARCHAR(50) DEFAULT NULL,
  `access_method` ENUM('QR_CODE', 'PIN', 'MANUAL_OVERRIDE') NOT NULL,
  `credential_used` VARCHAR(100) DEFAULT NULL,
  `status` ENUM('GRANTED', 'DENIED') NOT NULL,
  `denial_reason` VARCHAR(150) DEFAULT NULL,
  `relay_triggered` TINYINT(1) DEFAULT 0,
  `customer_name` VARCHAR(100) DEFAULT NULL,
  `court_name` VARCHAR(100) DEFAULT NULL,
  `raw_payload` JSON DEFAULT NULL,
  `accessed_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_iot_logs_time` (`accessed_at`),
  INDEX `idx_iot_logs_device` (`device_id`),
  INDEX `idx_iot_logs_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 9. MEMBERS TABLE (Peserta Member Berlangganan Perbulan & Harga Flat Tetap)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `member_code` VARCHAR(30) UNIQUE NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `package_name` VARCHAR(100) NOT NULL DEFAULT 'Member Padel Bulanan (Fixed Rate)',
  `monthly_price` DECIMAL(12,2) NOT NULL DEFAULT 850000.00,
  `court_id` INT DEFAULT 1,
  `pin_code` VARCHAR(10) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `status` ENUM('ACTIVE', 'EXPIRED', 'PENDING') DEFAULT 'ACTIVE',
  `notes` TEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_member_code` (`member_code`),
  INDEX `idx_member_phone` (`phone`),
  INDEX `idx_member_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 10. SYSTEM SETTINGS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE `system_settings` (
  `setting_key` VARCHAR(50) PRIMARY KEY,
  `setting_value` TEXT NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- SEED DATA (DATA AWAL)
-- =============================================================================

-- 1. Users Default (Password: admin123)
-- bcrypt valid hash for 'admin123': $2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `phone`, `is_active`) VALUES
(1, 'Super Admin Patra', 'superadmin@patrabooking.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'SUPER_ADMIN', '+628119876543', 1),
(2, 'Resepsionis Lokasi', 'admin@patrabooking.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'ADMIN', '+628123456789', 1),
(3, 'Budi Santoso', 'budi@gmail.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'CUSTOMER', '+628135551234', 1)
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 2. Master Fasilitas Lapangan (1 Lapangan PADEL & 1 Pintu Akses IoT)
INSERT INTO `courts` (`id`, `code`, `name`, `category`, `hourly_rate`, `open_time`, `close_time`, `iot_device_id`, `description`, `image_url`, `status`) VALUES
(1, 'PADL-01', 'Lapangan Padel (Panoramic Glass Court)', 'Padel', 150000.00, '06:00:00', '23:00:00', 'IOT-GATE-PADL-01', 'Lapangan Padel standar internasional dengan dinding kaca panoramic tempered 12mm, karpet rumput sintetis berpasir silika, pencahayaan LED 800 lux anti-glare.', 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&q=80', 'ACTIVE')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 3. Mesin IoT Access Control Hikvision DS-K1T342MFX (Gate Padel)
INSERT INTO `iot_devices` (`id`, `name`, `location`, `court_id`, `device_type`, `model`, `api_key`, `isapi_username`, `isapi_port`, `door_no`, `relay_pin`, `relay_active_low`, `relay_duration_ms`, `status`, `last_heartbeat`, `firmware_version`, `ip_address`) VALUES
('IOT-GATE-PADL-01', 'Hikvision DS-K1T342MFX - Gate Padel', 'Pintu Masuk Lapangan Padel (Glass Turnstile)', 1, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_padl01_key_9901', 'admin', 80, 1, 1, 1, 5000, 'ONLINE', NOW(), 'V3.2.30_build230912', '192.168.1.101')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 4. System Settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`) VALUES
('company_name', 'Patra Sport Arena & Wellness Center', 'Nama pengelola sarana olahraga'),
('access_grace_before_min', '15', 'Toleransi menit pintu boleh dibuka sebelum waktu booking mulai'),
('access_grace_after_min', '10', 'Toleransi menit pintu boleh dibuka setelah waktu booking selesai'),
('auto_payment_expiry_minutes', '30', 'Batas waktu pembayaran otomatis dalam menit'),
('telegram_bot_api_url', 'https://api.telegram.org', 'URL Telegram Bot API untuk notifikasi e-tiket'),
('telegram_notifications_enabled', 'true', 'Status aktif notifikasi Telegram Bot')
ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);

-- 5. Data Anggota Member Berlangganan Perbulan (Harga Tetap)
INSERT INTO `members` (`id`, `member_code`, `name`, `phone`, `email`, `package_name`, `monthly_price`, `court_id`, `pin_code`, `start_date`, `end_date`, `status`, `notes`) VALUES
(1, 'MBR-2026-001', 'Hendrawan Pratama', '+6281234567891', 'hendra@gmail.com', 'Member Padel Bulanan Reguler', 850000.00, 1, '123456', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 MONTH), 'ACTIVE', 'Langganan tetap perbulan (Harga Flat Rp 850.000)'),
(2, 'MBR-2026-002', 'Clarissa Wijaya', '+6281398765431', 'clarissa@gmail.com', 'Member Padel Bulanan VIP', 1250000.00, 1, '654321', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 MONTH), 'ACTIVE', 'Langganan bulanan VIP - Akses prioritas pagi & malam')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 6. Data Transaksi Kosong (Siap untuk input pemesanan baru)
-- Tabel bookings, payments, access_tickets, dan iot_access_logs dibiarkan kosong agar siap diinput dari awal.
