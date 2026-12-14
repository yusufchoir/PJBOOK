const bcrypt = require('bcryptjs');

// Password seed awal dari env DEFAULT_ADMIN_PASSWORD (khusus dev/demo)
const DEFAULT_SEED_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
const DEFAULT_PASSWORD_HASH = bcrypt.hashSync(DEFAULT_SEED_PASSWORD, 10);

const todayStr = new Date().toISOString().split('T')[0];

function getInitialData() {
  const users = [
    {
      id: 1,
      name: 'Super Admin Patra',
      email: 'superadmin@patrabooking.com',
      password_hash: DEFAULT_PASSWORD_HASH,
      role: 'SUPER_ADMIN',
      phone: '+628119876543',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Resepsionis Lokasi',
      email: 'admin@patrabooking.com',
      password_hash: DEFAULT_PASSWORD_HASH,
      role: 'ADMIN',
      phone: '+628123456789',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'Budi Santoso',
      email: 'budi@gmail.com',
      password_hash: DEFAULT_PASSWORD_HASH,
      role: 'CUSTOMER',
      phone: '+628135551234',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ];

  const courts = [
    {
      id: 1,
      code: 'PADL-01',
      name: 'Lapangan Padel (Panoramic Glass Court)',
      category: 'Padel',
      hourly_rate: 150000,
      open_time: '06:00:00',
      close_time: '23:00:00',
      iot_device_id: 'IOT-GATE-PADL-01',
      description: 'Lapangan Padel standar internasional dengan dinding kaca panoramic tempered 12mm, karpet rumput sintetis berpasir silika, pencahayaan LED 800 lux anti-glare.',
      image_url: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&q=80',
      status: 'ACTIVE'
    }
  ];

  const iotDevices = [
    {
      id: 'IOT-GATE-PADL-01',
      name: 'Hikvision DS-K1T342MFX - Gate Padel',
      location: 'Pintu Masuk Lapangan Padel (Glass Turnstile)',
      court_id: 1,
      device_type: 'HIKVISION_DS-K1T342MFX',
      model: 'DS-K1T342MFX',
      api_key: 'patra_sec_padl01_key_9901',
      isapi_username: 'admin',
      isapi_port: 80,
      door_no: 1,
      relay_pin: 1,
      relay_active_low: true,
      relay_duration_ms: 5000,
      status: 'ONLINE',
      last_heartbeat: new Date().toISOString(),
      firmware_version: 'V3.2.30_build230912',
      ip_address: '10.2.11.20'
    }
  ];

  // Data Member Berlangganan Bulanan (Harga Flat Tetap)
  const members = [
    {
      id: 1,
      member_code: 'MBR-2026-001',
      name: 'Hendrawan Pratama',
      phone: '+6281234567891',
      email: 'hendra@gmail.com',
      package_name: 'Member Padel Bulanan Reguler',
      monthly_price: 850000,
      court_id: 1,
      pin_code: '123456',
      start_date: todayStr,
      end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'ACTIVE',
      notes: 'Langganan tetap perbulan (Harga Flat Rp 850.000)',
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      member_code: 'MBR-2026-002',
      name: 'Clarissa Wijaya',
      phone: '+6281398765431',
      email: 'clarissa@gmail.com',
      package_name: 'Member Padel Bulanan VIP',
      monthly_price: 1250000,
      court_id: 1,
      pin_code: '654321',
      start_date: todayStr,
      end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'ACTIVE',
      notes: 'Langganan bulanan VIP - Akses prioritas pagi & malam',
      created_at: new Date().toISOString()
    }
  ];

  // Bookings kosong agar pengguna dapat menginput dari awal secara bersih
  const bookings = [];
  const payments = [];
  const tickets = [];
  const iotAccessLogs = [];

  return { users, courts, iotDevices, members, bookings, payments, tickets, iotAccessLogs };
}

module.exports = { getInitialData };
