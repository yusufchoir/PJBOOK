process.env.NODE_ENV = 'test';
process.env.DB_TYPE = 'memory';
process.env.ALLOW_MEMORY_FALLBACK = 'true';
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/db');
const reminderService = require('../src/services/reminderService');

describe('15-Minute Booking Remaining Email Alarm', () => {
  it('sends email alarm once when booking has <= 15 minutes remaining and skips bookings > 15 minutes away', async () => {
    await db.init();

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const fmtTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

    // Booking 1: ends in 10 minutes -> MUST trigger alarm
    const startSoon = new Date(now.getTime() - 50 * 60000);
    const endSoon = new Date(now.getTime() + 10 * 60000);
    const bSoon = await db.bookings.create({
      customer_name: 'Alarm Target User',
      customer_phone: '081200000001',
      customer_email: 'target@example.com',
      court_id: 1,
      court_name: 'MEETING ROOM 1',
      booking_date: fmtDate(startSoon),
      start_time: fmtTime(startSoon),
      end_time: fmtTime(endSoon),
      duration_hours: 1,
      total_price: 150000,
      status: 'CONFIRMED'
    });

    // Booking 2: ends in 45 minutes -> MUST NOT trigger alarm
    const startLater = new Date(now.getTime() - 15 * 60000);
    const endLater = new Date(now.getTime() + 45 * 60000);
    const bLater = await db.bookings.create({
      customer_name: 'Later User',
      customer_phone: '081200000002',
      customer_email: 'later@example.com',
      court_id: 1,
      court_name: 'MEETING ROOM 1',
      booking_date: fmtDate(startLater),
      start_time: fmtTime(startLater),
      end_time: fmtTime(endLater),
      duration_hours: 1,
      total_price: 150000,
      status: 'CONFIRMED'
    });

    const firstRun = await reminderService.checkAndSend15MinAlarms(db);
    assert.equal(firstRun.sent, 1);

    const updatedSoon = await db.bookings.findById(bSoon.id);
    const updatedLater = await db.bookings.findById(bLater.id);
    assert.equal(updatedSoon.reminder_15m_sent, 1);
    assert.equal(updatedLater.reminder_15m_sent, 0);

    // Second run must NOT resend
    const secondRun = await reminderService.checkAndSend15MinAlarms(db);
    assert.equal(secondRun.sent, 0);
  });
});
