const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_TYPE = 'memory';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_minimum_32_characters_long_1234';
process.env.XENDIT_SECRET_KEY = 'xnd_development_test_secret_key_123456';
process.env.XENDIT_CALLBACK_TOKEN = 'xendit_test_callback_token_999';

const app = require('../src/app');
const db = require('../src/db');
const xenditService = require('../src/services/xenditService');
const paymentService = require('../src/services/paymentService');

describe('Xendit Payment Gateway Integration', () => {
  let server;
  let baseUrl;

  before(async () => {
    await db.init();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    xenditService.resetOverride();
    await new Promise((resolve) => server.close(resolve));
  });

  it('exposes safe public config without secret key and verifies x-callback-token', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/payments/xendit/config`);
    assert.equal(cfgRes.status, 200);
    const cfgJson = await cfgRes.json();
    assert.equal(cfgJson.success, true);
    assert.equal(cfgJson.data.configured, true);
    assert.equal(cfgJson.data.env, 'sandbox');
    assert.equal('secret_key' in cfgJson.data, false);
    assert.equal(xenditService.verifyCallbackToken('xendit_test_callback_token_999'), true);
    assert.equal(xenditService.verifyCallbackToken('wrong_token'), false);
  });

  it('rejects invalid x-callback-token with 401 and confirms booking + issues QR/PIN on valid PAID callback', async () => {
    const booking = await db.bookings.create({
      user_id: 3,
      court_id: 1,
      booking_date: '2027-07-20',
      start_time: '10:00:00',
      end_time: '11:00:00',
      duration_hours: 1,
      total_price: 150000,
      customer_name: 'Xendit Test Customer',
      customer_phone: '081234567892',
      customer_email: 'xendit@example.com',
      status: 'PENDING',
      booking_source: 'WEB'
    });

    await db.payments.create({
      id: `PAY-XD-${Date.now()}`,
      booking_id: booking.id,
      payment_method: 'XENDIT',
      va_bank: 'XENDIT_INVOICE',
      va_number: 'inv_xendit_test_001',
      amount: 150000,
      status: 'UNPAID'
    });

    // 1. Invalid callback token -> 401
    const badRes = await fetch(`${baseUrl}/api/payments/xendit/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-callback-token': 'invalid_token'
      },
      body: JSON.stringify({
        id: 'inv_xendit_test_001',
        external_id: booking.id,
        status: 'PAID',
        amount: 150000
      })
    });
    assert.equal(badRes.status, 401);

    // 2. Valid token & status=PAID -> 200 & booking CONFIRMED + ticket created
    const okRes = await fetch(`${baseUrl}/api/payments/xendit/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-callback-token': 'xendit_test_callback_token_999'
      },
      body: JSON.stringify({
        id: 'inv_xendit_test_001',
        external_id: booking.id,
        status: 'PAID',
        amount: 150000,
        payment_method: 'QRIS',
        payment_channel: 'QRIS'
      })
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.success, true);

    const updated = await db.bookings.findById(booking.id);
    assert.equal(updated.status, 'CONFIRMED');
    assert.equal(updated.payment.status, 'PAID');
    assert.ok(updated.ticket && updated.ticket.pin_code && updated.ticket.qr_token);
  });

  it('allows SUPER_ADMIN to configure Xendit settings and switch active provider while masking secrets', async () => {
    const unauth = await fetch(`${baseUrl}/api/payments/xendit/settings`);
    assert.equal(unauth.status, 401);

    const superLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@patrabooking.com', password: 'admin123' })
    });
    const { token: superToken } = await superLogin.json();

    try {
      const saveRes = await fetch(`${baseUrl}/api/payments/xendit/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superToken}`
        },
        body: JSON.stringify({
          enabled: true,
          secret_key: 'xnd_production_live_key_abcd9876',
          callback_token: 'cb_token_live_5432',
          provider_preference: 'XENDIT',
          success_redirect_url: 'https://pjbook.maudynetwork.id',
          failure_redirect_url: 'https://pjbook.maudynetwork.id'
        })
      });
      assert.equal(saveRes.status, 200);
      const saveBody = await saveRes.json();
      assert.equal(saveBody.success, true);
      assert.equal(saveBody.data.env, 'production');
      assert.equal(saveBody.data.has_secret_key, true);
      assert.equal(saveBody.data.secret_key_masked.endsWith('9876'), true);
      assert.equal(saveBody.data.has_callback_token, true);
      assert.equal(saveBody.data.callback_token_masked.endsWith('5432'), true);
      assert.equal('secret_key' in saveBody.data, false);
      assert.equal('callback_token' in saveBody.data, false);
      assert.equal(saveBody.data.provider_preference, 'XENDIT');
      assert.equal(saveBody.data.active_provider, 'XENDIT');

      // Public gateway-status reports XENDIT while enabled
      const gwOnRes = await fetch(`${baseUrl}/api/payments/gateway-status`);
      assert.equal(gwOnRes.status, 200);
      const gwOnBody = await gwOnRes.json();
      assert.equal(gwOnBody.data.active_provider, 'XENDIT');
      assert.equal(gwOnBody.data.xendit.configured, true);

      // Disabling Xendit hides Xendit from active_provider
      await fetch(`${baseUrl}/api/payments/xendit/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superToken}`
        },
        body: JSON.stringify({ enabled: false })
      });
      const gwOffRes = await fetch(`${baseUrl}/api/payments/gateway-status`);
      const gwOffBody = await gwOffRes.json();
      assert.equal(gwOffBody.data.xendit.configured, false);
      assert.notEqual(gwOffBody.data.active_provider, 'XENDIT');
    } finally {
      xenditService.resetOverride();
      await paymentService.setActiveProvider(db, 'AUTO');
    }
  });
});
