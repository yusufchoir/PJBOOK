const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_TYPE = 'memory';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_minimum_32_characters_long_1234';
process.env.PAYMENT_WEBHOOK_SECRET = 'test_payment_secret';
process.env.HIKVISION_WEBHOOK_SECRET = 'test_hikvision_secret';
process.env.CORS_ORIGIN = 'https://allowed.example.com';

const app = require('../src/app');

describe('IoT Webhook, Device Auth, Body Limits & CORS', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('requires valid secret on /api/iot/hikvision/event', async () => {
    const unauth = await fetch(`${baseUrl}/api/iot/hikvision/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'AccessControllerEvent', AccessControllerEvent: {} })
    });
    assert.equal(unauth.status, 401);

    const auth = await fetch(`${baseUrl}/api/iot/hikvision/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hikvision-Secret': 'test_hikvision_secret'
      },
      body: JSON.stringify({ eventType: 'AccessControllerEvent', AccessControllerEvent: {} })
    });
    assert.equal(auth.status, 200);
    const body = await auth.json();
    assert.equal(body.statusCode, 1);
  });

  it('requires device_key and blocks time-window bypass for non-staff on /api/iot/access/validate', async () => {
    // Without X-Device-Key -> DENIED INVALID_DEVICE_API_KEY
    const noKeyRes = await fetch(`${baseUrl}/api/iot/access/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_id: 'IOT-GATE-PADL-01',
        access_method: 'PIN',
        credential: '123456'
      })
    });
    assert.equal(noKeyRes.status, 200);
    const noKeyBody = await noKeyRes.json();
    assert.equal(noKeyBody.status, 'DENIED');
    assert.equal(noKeyBody.denial_reason, 'INVALID_DEVICE_API_KEY');

    // Create a confirmed future booking via Admin walk-in to get a real PIN
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@patrabooking.com', password: 'admin123' })
    });
    const { token: adminToken } = await loginRes.json();

    const walkInRes = await fetch(`${baseUrl}/api/bookings/walk-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        customer_name: 'Future Player',
        customer_phone: '0812345000',
        court_id: 1,
        booking_date: '2029-12-30',
        start_time: '14:00',
        duration_hours: 1,
        auto_confirm: true
      })
    });
    assert.equal(walkInRes.status, 201);
    const walkInBody = await walkInRes.json();
    const pin = walkInBody.data.ticket.pin_code;

    // Non-staff with valid device_key CANNOT bypass time window
    const bypassRes = await fetch(`${baseUrl}/api/iot/access/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Key': 'patra_sec_padl01_key_9901'
      },
      body: JSON.stringify({
        device_id: 'IOT-GATE-PADL-01',
        access_method: 'PIN',
        credential: pin,
        bypass_time_window: true
      })
    });
    assert.equal(bypassRes.status, 200);
    const bypassBody = await bypassRes.json();
    assert.equal(bypassBody.status, 'DENIED');
    assert.equal(bypassBody.denial_reason, 'TOO_EARLY');
  });

  it('rejects oversized JSON payload (> 1 MB) with 413', async () => {
    const huge = 'x'.repeat(1.2 * 1024 * 1024);
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: huge, password: 'x' })
    });
    assert.equal(res.status, 413);
  });

  it('enforces CORS origin allowlist', async () => {
    const evilRes = await fetch(`${baseUrl}/api/status`, {
      headers: { Origin: 'https://evil.example.com' }
    });
    assert.equal(evilRes.headers.get('access-control-allow-origin'), null);

    const okRes = await fetch(`${baseUrl}/api/status`, {
      headers: { Origin: 'https://allowed.example.com' }
    });
    assert.equal(okRes.headers.get('access-control-allow-origin'), 'https://allowed.example.com');
  });
});
