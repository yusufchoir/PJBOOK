-- =============================================================================
-- PATRABOOKING SEED DATA
-- Default Users, Courts, IoT Devices, Sample Bookings, Tickets & Access Logs
-- =============================================================================

-- 1. Default Users (Password: 'admin123' hashed with bcrypt)
INSERT INTO users (id, name, email, password_hash, role, phone) VALUES
(1, 'Super Admin Patra', 'superadmin@patrabooking.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'SUPER_ADMIN', '+628119876543'),
(2, 'Resepsionis Lokasi', 'admin@patrabooking.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'ADMIN', '+628123456789'),
(3, 'Budi Santoso', 'budi@gmail.com', '$2a$10$VDB/5702CYqHAKibpMyb9.o3ngJjAu5352VRM5BF6J50AFuLc4NM6', 'CUSTOMER', '+628135551234')
ON CONFLICT (email) DO NOTHING;

-- 2. Master Courts
INSERT INTO courts (id, code, name, category, hourly_rate, open_time, close_time, iot_device_id, description, image_url, status) VALUES
(1, 'BADM-01', 'Lapangan Badminton A (Vinyl Yonex)', 'Bulutangkis', 65000.00, '07:00:00', '23:00:00', 'IOT-GATE-BADM-01', 'Karpet Vinyl Yonex standar BWF, pencahayaan 500 lux anti-silau, ventilasi prima.', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&q=80', 'ACTIVE'),
(2, 'BADM-02', 'Lapangan Badminton B (Vinyl Yonex)', 'Bulutangkis', 65000.00, '07:00:00', '23:00:00', 'IOT-GATE-BADM-02', 'Karpet Vinyl Yonex standar BWF, tribun mini penonton, dispenser air mineral.', 'https://images.unsplash.com/photo-1613918431703-aa503e48eb84?w=800&q=80', 'ACTIVE'),
(3, 'FUTS-01', 'Lapangan Futsal 1 (Rumput Sintetis FIFA)', 'Futsal', 150000.00, '07:00:00', '23:00:00', 'IOT-GATE-FUTS-01', 'Rumput sintetis monofilament tebal 5cm, jaring pengaman keliling 6 meter, bola standar turnamen.', 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=800&q=80', 'ACTIVE'),
(4, 'TENS-01', 'Lapangan Tenis Outdoor (Plexipave)', 'Tenis', 100000.00, '06:00:00', '22:00:00', 'IOT-GATE-TENS-01', 'Hard court akrilik Plexipave anti-selip standar ITF, net Wilson kompetisi resmi.', 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=800&q=80', 'ACTIVE'),
(5, 'BASK-01', 'Lapangan Basket Indoor (Parquet Kayu)', 'Basket', 175000.00, '08:00:00', '23:00:00', 'IOT-GATE-BASK-01', 'Lantai Kayu Maple impor berkualitas tinggi dengan ring per baja hidrolik pegas.', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&q=80', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- 3. IoT Access Control Devices (Mesin Pintu Otomatis Hikvision DS-K1T342MFX)
INSERT INTO iot_devices (id, name, location, court_id, device_type, model, api_key, isapi_username, isapi_port, door_no, relay_pin, relay_active_low, relay_duration_ms, status, last_heartbeat, firmware_version, ip_address) VALUES
('IOT-GATE-BADM-01', 'Hikvision DS-K1T342MFX - Gate Badminton A', 'Lantai 1 - Sayap Kiri', 1, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_badm01_key_8899', 'admin', 80, 1, 1, true, 5000, 'ONLINE', CURRENT_TIMESTAMP, 'V3.2.30_build230912', '192.168.1.101'),
('IOT-GATE-BADM-02', 'Hikvision DS-K1T342MFX - Gate Badminton B', 'Lantai 1 - Sayap Kanan', 2, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_badm02_key_8898', 'admin', 80, 1, 1, true, 5000, 'ONLINE', CURRENT_TIMESTAMP, 'V3.2.30_build230912', '192.168.1.102'),
('IOT-GATE-FUTS-01', 'Hikvision DS-K1T342MFX - Gate Futsal 1', 'Lantai 1 - Lapangan Utama', 3, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_futs01_key_7711', 'admin', 80, 1, 1, true, 7000, 'ONLINE', CURRENT_TIMESTAMP, 'V3.2.30_build230912', '192.168.1.103'),
('IOT-GATE-TENS-01', 'Hikvision DS-K1T342MFX - Gate Tenis Outdoor', 'Area Outdoor Gazebo', 4, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_tens01_key_6622', 'admin', 80, 1, 1, true, 5000, 'ONLINE', CURRENT_TIMESTAMP, 'V3.2.30_build230912', '192.168.1.104'),
('IOT-GATE-BASK-01', 'Hikvision DS-K1T342MFX - Gate Basket Indoor', 'Lantai 2 - Arena Basket', 5, 'HIKVISION_DS-K1T342MFX', 'DS-K1T342MFX', 'patra_sec_bask01_key_5533', 'admin', 80, 1, 1, true, 6000, 'ONLINE', CURRENT_TIMESTAMP, 'V3.2.30_build230912', '192.168.1.105')
ON CONFLICT (id) DO NOTHING;

-- 4. Sample System Settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('company_name', 'Patra Sport Arena & Wellness Center', 'Nama pengelola sarana olahraga'),
('access_grace_before_min', '15', 'Toleransi menit pintu boleh dibuka sebelum waktu booking mulai'),
('access_grace_after_min', '10', 'Toleransi menit pintu boleh dibuka setelah waktu booking selesai'),
('auto_payment_expiry_minutes', '30', 'Batas waktu pembayaran otomatis dalam menit'),
('telegram_bot_api_url', 'https://api.telegram.org', 'URL Telegram Bot API untuk notifikasi e-tiket'),
('telegram_notifications_enabled', 'true', 'Status aktif notifikasi Telegram Bot')
ON CONFLICT (setting_key) DO NOTHING;

-- 5. Sample Bookings, Payments, Tickets, and IoT Logs
-- Booking 1: Hari ini (Aktif)
INSERT INTO bookings (id, customer_name, customer_phone, customer_email, court_id, booking_date, start_time, end_time, duration_hours, booking_source, total_price, status) VALUES
('PB-20261028-001', 'Ahmad Dhani', '+6281234567890', 'ahmad@gmail.com', 1, CURRENT_DATE, '14:00:00', '16:00:00', 2.0, 'ONLINE', 130000.00, 'CONFIRMED'),
('PB-20261028-002', 'Rian D''Masiv', '+6281398765432', 'rian@gmail.com', 3, CURRENT_DATE, '16:00:00', '18:00:00', 2.0, 'ONLINE', 300000.00, 'CONFIRMED'),
('PB-20261028-003', 'Walk-in Pelanggan Pak Joni', '+6281122334455', 'joni@gmail.com', 2, CURRENT_DATE, '10:00:00', '12:00:00', 2.0, 'WALK_IN', 130000.00, 'COMPLETED')
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (id, booking_id, payment_method, va_bank, va_number, amount, expired_at, paid_at, status, gateway_transaction_id) VALUES
('PAY-20261028-001', 'PB-20261028-001', 'AUTO_PAYMENT', 'AUTO', 'AUTO-20261028-001', 130000.00, CURRENT_TIMESTAMP + INTERVAL '30 minutes', CURRENT_TIMESTAMP - INTERVAL '15 minutes', 'PAID', 'AUTO-TRX-987123981'),
('PAY-20261028-002', 'PB-20261028-002', 'AUTO_PAYMENT', 'AUTO', 'AUTO-20261028-002', 300000.00, CURRENT_TIMESTAMP + INTERVAL '30 minutes', CURRENT_TIMESTAMP - INTERVAL '10 minutes', 'PAID', 'AUTO-TRX-443322119'),
('PAY-20261028-003', 'PB-20261028-003', 'AUTO_PAYMENT', 'AUTO', 'AUTO-20261028-003', 130000.00, CURRENT_TIMESTAMP - INTERVAL '4 hours', CURRENT_TIMESTAMP - INTERVAL '4 hours', 'PAID', 'AUTO-TRX-123456789')
ON CONFLICT (id) DO NOTHING;

INSERT INTO access_tickets (id, booking_id, court_id, qr_token, pin_code, valid_from, valid_until, is_active, access_count, telegram_sent) VALUES
('TCK-20261028-001', 'PB-20261028-001', 1, 'PATRA-BADM01-TCK98217', '829145', (CURRENT_DATE + TIME '13:45:00')::timestamp with time zone, (CURRENT_DATE + TIME '16:10:00')::timestamp with time zone, true, 1, true),
('TCK-20261028-002', 'PB-20261028-002', 3, 'PATRA-FUTS01-TCK44192', '512783', (CURRENT_DATE + TIME '15:45:00')::timestamp with time zone, (CURRENT_DATE + TIME '18:10:00')::timestamp with time zone, true, 0, true),
('TCK-20261028-003', 'PB-20261028-003', 2, 'PATRA-BADM02-TCK11902', '319456', (CURRENT_DATE + TIME '09:45:00')::timestamp with time zone, (CURRENT_DATE + TIME '12:10:00')::timestamp with time zone, false, 2, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO iot_access_logs (device_id, booking_id, ticket_id, access_method, credential_used, status, denial_reason, relay_triggered, customer_name, court_name, accessed_at) VALUES
('IOT-GATE-BADM-01', 'PB-20261028-001', 'TCK-20261028-001', 'QR_CODE', 'PATRA-BADM01-TCK98***', 'GRANTED', NULL, true, 'Ahmad Dhani', 'Lapangan Badminton A (Vinyl Yonex)', CURRENT_TIMESTAMP - INTERVAL '25 minutes'),
('IOT-GATE-BADM-01', NULL, NULL, 'PIN', '998811', 'DENIED', 'PIN_NOT_FOUND', false, NULL, 'Lapangan Badminton A (Vinyl Yonex)', CURRENT_TIMESTAMP - INTERVAL '15 minutes'),
('IOT-GATE-BADM-02', 'PB-20261028-003', 'TCK-20261028-003', 'PIN', '319456', 'GRANTED', NULL, true, 'Walk-in Pelanggan Pak Joni', 'Lapangan Badminton B (Vinyl Yonex)', CURRENT_TIMESTAMP - INTERVAL '3 hours');
