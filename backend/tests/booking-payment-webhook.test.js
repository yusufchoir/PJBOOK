const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');

process.env.DB_TYPE = 'memory';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_minimum_32_characters_long_1234';
process.env.PAYMENT_WEBHOOK_SECRET = 'test_payment_secret';
process.env.HIKVISION_WEBHOOK_SECRET = 'test_hikvision_secret';
process.env.CORS_ORIGIN = 'https://allowed.example.com';

const app = require('../src/app');

describe('Auto Payment, Telegram Notification, Booking Ownership & Webhook', () => {
  let server;
  let baseUrl;
  let telegramServer;
  let telegramBaseUrl;
  const telegramRequests = [];

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    telegramServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        try {
          telegramRequests.push({
            method: req.method,
            url: req.url,
            body: body ? JSON.parse(body) : null
          });
        } catch (_) {}
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, result: { message_id: 101 } }));
      });
    });
    await new Promise((resolve) => telegramServer.listen(0, '127.0.0.1', resolve));
    telegramBaseUrl = `http://127.0.0.1:${telegramServer.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => telegramServer.close(resolve));
  });

  async function registerCustomer(name, email) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        password: 'password123',
        phone: '081234567890'
      })
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    return body.token;
  }

  it('auto-confirms payment on booking creation and delivers ticket via Telegram Bot API', async () => {
    const token = await registerCustomer('Auto Pay User', 'autopay@example.com');

    const prevToken = process.env.TELEGRAM_BOT_TOKEN;
    const prevChatId = process.env.TELEGRAM_CHAT_ID;
    const prevBase = process.env.TELEGRAM_API_BASE_URL;
    try {
      process.env.TELEGRAM_BOT_TOKEN = '123456:TEST_BOT_TOKEN';
      process.env.TELEGRAM_CHAT_ID = '-100999888';
      process.env.TELEGRAM_API_BASE_URL = telegramBaseUrl;
      telegramRequests.length = 0;

      const res = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          customer_name: 'Auto Pay User',
          customer_phone: '081234567890',
          telegram_chat_id: '987654321',
          court_id: 1,
          booking_date: '2027-06-15',
          start_time: '09:00',
          duration_hours: 1
        })
      });
      assert.equal(res.status, 201);
      const body = await res.json();

      assert.equal(body.data.booking.status, 'CONFIRMED');
      assert.equal(body.data.payment.status, 'PAID');
      assert.equal(body.data.payment.payment_method, 'AUTO_PAYMENT');
      assert.ok(body.data.ticket.qr_token);
      assert.equal(body.data.notification.channel, 'TELEGRAM');
      assert.equal(body.data.notification.mode, 'LIVE');
      assert.equal(body.data.notification.status, 'DELIVERED');

      // Bot API must have received sendMessage calls for both customer chat_id & venue group
      assert.equal(telegramRequests.length, 2);
      assert.equal(telegramRequests[0].url, '/bot123456:TEST_BOT_TOKEN/sendMessage');
      assert.equal(telegramRequests[0].body.parse_mode, 'HTML');
      assert.ok(telegramRequests[0].body.text.includes(body.data.booking.id));
      assert.ok(telegramRequests[0].body.text.includes(body.data.ticket.qr_token));
    } finally {
      if (prevToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
      else process.env.TELEGRAM_BOT_TOKEN = prevToken;
      if (prevChatId === undefined) delete process.env.TELEGRAM_CHAT_ID;
      else process.env.TELEGRAM_CHAT_ID = prevChatId;
      if (prevBase === undefined) delete process.env.TELEGRAM_API_BASE_URL;
      else process.env.TELEGRAM_API_BASE_URL = prevBase;
    }
  });

  it('enforces booking ownership, conflict detection, webhook HMAC, and payment simulation flag when auto_pay=false', async () => {
    const tokenA = await registerCustomer('Customer A', 'cust.a@example.com');
    const tokenB = await registerCustomer('Customer B', 'cust.b@example.com');

    const bookingDate = '2027-05-10';
    const createRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        customer_name: 'Customer A',
        customer_phone: '081234567890',
        court_id: 1,
        booking_date: bookingDate,
        start_time: '10:00',
        duration_hours: 1,
        auto_pay: false
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const bookingId = created.data.booking.id;
    const paymentId = created.data.payment.id;
    const paymentRef = created.data.payment.va_number;

    // Duplicate slot returns 409
    const conflictRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`
      },
      body: JSON.stringify({
        customer_name: 'Customer B',
        customer_phone: '081299998888',
        court_id: 1,
        booking_date: bookingDate,
        start_time: '10:00',
        duration_hours: 1
      })
    });
    assert.equal(conflictRes.status, 409);

    // Customer B cannot read or simulate Customer A's booking/payment
    const getBRes = await fetch(`${baseUrl}/api/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(getBRes.status, 403);

    const simBRes = await fetch(`${baseUrl}/api/payments/${paymentId}/simulate-pay`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(simBRes.status, 403);

    const listBRes = await fetch(`${baseUrl}/api/bookings`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(listBRes.status, 200);
    const listB = await listBRes.json();
    assert.equal(listB.data.some((b) => b.id === bookingId), false);

    // Customer A can view their own booking
    const getARes = await fetch(`${baseUrl}/api/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(getARes.status, 200);

    // Webhook without signature is rejected (401)
    const unauthHook = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_ref: paymentRef, status: 'PAID' })
    });
    assert.equal(unauthHook.status, 401);

    // Webhook with valid HMAC and FAILED status is ignored
    const failedPayload = JSON.stringify({ payment_ref: paymentRef, transaction_id: 'TRX-FAIL-1', status: 'FAILED' });
    const failedSig = crypto.createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET).update(failedPayload).digest('hex');
    const failedHook = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': `sha256=${failedSig}`
      },
      body: failedPayload
    });
    assert.equal(failedHook.status, 200);
    const failedBody = await failedHook.json();
    assert.equal(failedBody.ignored, true);

    const stillPendingRes = await fetch(`${baseUrl}/api/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const stillPending = await stillPendingRes.json();
    assert.equal(stillPending.data.status, 'PENDING');

    // Webhook with valid HMAC and PAID status confirms booking and issues ticket
    const paidPayload = JSON.stringify({ payment_ref: paymentRef, transaction_id: 'TRX-OK-1', status: 'PAID' });
    const paidSig = crypto.createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET).update(paidPayload).digest('hex');
    const paidHook = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': `sha256=${paidSig}`
      },
      body: paidPayload
    });
    assert.equal(paidHook.status, 200);
    const paidBody = await paidHook.json();
    assert.equal(paidBody.success, true);
    assert.ok(paidBody.data.pin_code);
    assert.ok(paidBody.data.qr_token);
    assert.equal(paidBody.data.notification.channel, 'TELEGRAM');

    const confirmedRes = await fetch(`${baseUrl}/api/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const confirmed = await confirmedRes.json();
    assert.equal(confirmed.data.status, 'CONFIRMED');
    assert.equal(confirmed.data.ticket.pin_code, paidBody.data.pin_code);

    // simulate-pay disabled when ALLOW_PAYMENT_SIMULATION=false
    const prevSim = process.env.ALLOW_PAYMENT_SIMULATION;
    try {
      process.env.ALLOW_PAYMENT_SIMULATION = 'false';
      const simOffRes = await fetch(`${baseUrl}/api/payments/${paymentId}/simulate-pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.equal(simOffRes.status, 403);
    } finally {
      if (prevSim === undefined) {
        delete process.env.ALLOW_PAYMENT_SIMULATION;
      } else {
        process.env.ALLOW_PAYMENT_SIMULATION = prevSim;
      }
    }
  });
});
