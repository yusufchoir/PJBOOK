const mysql = require('../backend/node_modules/mysql2/promise');

async function seedDates() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'patrabooking'
  });

  console.log('Connected to MySQL. Adding synchronized bookings for Nov 11, 2026...');

  const bookings = [
    {
      id: 'PB-20261111-001',
      customer_name: 'Bambang Pamungkas',
      customer_phone: '+6281211223344',
      customer_email: 'bambang@gmail.com',
      court_id: 3,
      booking_date: '2026-11-11',
      start_time: '10:00:00',
      end_time: '12:00:00',
      duration_hours: 2,
      booking_source: 'ONLINE',
      total_price: 300000,
      status: 'CONFIRMED'
    },
    {
      id: 'PB-20261111-002',
      customer_name: 'Taufik Hidayat',
      customer_phone: '+6281355667788',
      customer_email: 'taufik@gmail.com',
      court_id: 1,
      booking_date: '2026-11-11',
      start_time: '15:00:00',
      end_time: '17:00:00',
      duration_hours: 2,
      booking_source: 'ONLINE',
      total_price: 130000,
      status: 'CONFIRMED'
    },
    {
      id: 'PB-20261111-003',
      customer_name: 'Yayuk Basuki',
      customer_phone: '+6281988776655',
      customer_email: 'yayuk@gmail.com',
      court_id: 4,
      booking_date: '2026-11-11',
      start_time: '16:00:00',
      end_time: '18:00:00',
      duration_hours: 2,
      booking_source: 'ONLINE',
      total_price: 200000,
      status: 'CONFIRMED'
    },
    {
      id: 'PB-20261111-004',
      customer_name: 'Andi Walk-In Kasir',
      customer_phone: '+6281233445566',
      customer_email: 'andi@gmail.com',
      court_id: 2,
      booking_date: '2026-11-11',
      start_time: '19:00:00',
      end_time: '21:00:00',
      duration_hours: 2,
      booking_source: 'WALK_IN',
      total_price: 130000,
      status: 'CONFIRMED'
    }
  ];

  for (const b of bookings) {
    await conn.query(
      `INSERT INTO bookings (id, customer_name, customer_phone, customer_email, court_id, booking_date, start_time, end_time, duration_hours, booking_source, total_price, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE customer_name = VALUES(customer_name), booking_date = VALUES(booking_date)`,
      [b.id, b.customer_name, b.customer_phone, b.customer_email, b.court_id, b.booking_date, b.start_time, b.end_time, b.duration_hours, b.booking_source, b.total_price, b.status]
    );

    await conn.query(
      `INSERT INTO payments (id, booking_id, payment_method, va_bank, va_number, amount, expired_at, paid_at, status, gateway_transaction_id)
       VALUES (?, ?, 'AUTO_PAYMENT', 'AUTO', ?, ?, NOW() + INTERVAL 30 MINUTE, NOW() - INTERVAL 10 MINUTE, 'PAID', ?)
       ON DUPLICATE KEY UPDATE status = 'PAID'`,
      [`PAY-${b.id}`, b.id, `AUTO-${b.id}`, b.total_price, `AUTO-TRX-${b.id}`]
    );

    const pin = Math.floor(100000 + Math.random() * 900000).toString();
    await conn.query(
      `INSERT INTO access_tickets (id, booking_id, court_id, qr_token, pin_code, valid_from, valid_until, is_active, access_count, telegram_sent)
       VALUES (?, ?, ?, ?, ?, '2026-11-11 08:00:00', '2026-11-11 23:00:00', 1, 0, 1)
       ON DUPLICATE KEY UPDATE is_active = 1`,
      [`TCK-${b.id}`, b.id, b.court_id, `TOKEN-${b.id}`, pin]
    );
  }

  const [res] = await conn.query('SELECT count(*) as total, count(distinct booking_date) as dates FROM bookings');
  console.log(`✅ Success! Total bookings in MySQL: ${res[0].total} across ${res[0].dates} distinct dates.`);
  await conn.end();
}

seedDates().catch(console.error);
