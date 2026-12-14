process.env.NODE_ENV = 'test';
process.env.DB_TYPE = 'memory';
process.env.ALLOW_MEMORY_FALLBACK = 'true';
process.env.JWT_SECRET = 'test-secret-key-minimum-32-characters-long-12345';
process.env.DUITKU_MERCHANT_CODE = 'DS99999';
process.env.DUITKU_API_KEY = 'duitku_test_api_key_secret_123';
process.env.DUITKU_ENV = 'sandbox';
process.env.DUITKU_PAYMENT_METHOD = 'SP';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const db = require('../src/db');
const app = require('../src/app');
const duitkuService = require('../src/services/duitkuService');

let server;
let baseUrl;

describe('Duitku.com Payment Gateway Integration', () => {
  before(async () => {
    await db.init();
    await new Promise((resolve) => {
      server = http.createServer(app).listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('computes MD5 Inquiry & Callback signatures accurately and exposes safe public config', async () => {
    const inqSig = duitkuService.createInquirySignature('DS99999', 'PB-100', 150000, 'duitku_test_api_key_secret_123');
    assert.equal(inqSig.length, 32);

    const cbSig = duitkuService.createCallbackSignature('DS99999', '150000', 'PB-100', 'duitku_test_api_key_secret_123');
    assert.equal(duitkuService.verifyCallbackSignature({
      merchantCode: 'DS99999',
      amount: '150000',
      merchantOrderId: 'PB-100',
      signature: cbSig
    }), true);

    assert.equal(duitkuService.verifyCallbackSignature({
      merchantCode: 'DS99999',
      amount: '150000',
      merchantOrderId: 'PB-100',
      signature: '00000000000000000000000000000000'
    }), false);

    const cfgRes = await fetch(`${baseUrl}/api/payments/duitku/config`);
    const cfgJson = await cfgRes.json();
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgJson.data.configured, true);
    assert.equal(cfgJson.data.env, 'sandbox');
    assert.equal(cfgJson.data.apiKey, undefined);
  });

  it('rejects invalid Duitku callback signature with 401 and confirms booking + issues QR/PIN on valid resultCode=00 callback', async () => {
    const booking = await db.bookings.create({
      customer_name: 'Duitku Test Customer',
      customer_phone: '081234567891',
      customer_email: 'duitku@example.com',
      court_id: 1,
      court_name: 'MEETING ROOM 1',
      booking_date: '2027-06-15',
      start_time: '09:00:00',
      end_time: '10:00:00',
      duration_hours: 1,
      total_price: 150000,
      status: 'PENDING'
    });

    await db.payments.create({
      id: `PAY-DK-${Date.now()}`,
      booking_id: booking.id,
      payment_method: 'QRIS',
      va_bank: 'DUITKU_QRIS',
      va_number: 'DK-REF-001',
      amount: 150000,
      status: 'UNPAID'
    });

    // 1. Invalid signature -> 401
    const badRes = await fetch(`${baseUrl}/api/payments/duitku/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        merchantCode: 'DS99999',
        amount: '150000',
        merchantOrderId: booking.id,
        resultCode: '00',
        reference: 'DK-REF-001',
        signature: 'invalid_sig'
      })
    });
    assert.equal(badRes.status, 401);

    // 2. Valid signature & resultCode=00 -> 200 & booking CONFIRMED + ticket created
    const validSig = duitkuService.createCallbackSignature('DS99999', '150000', booking.id, 'duitku_test_api_key_secret_123');
    const okRes = await fetch(`${baseUrl}/api/payments/duitku/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        merchantCode: 'DS99999',
        amount: '150000',
        merchantOrderId: booking.id,
        paymentCode: 'SP',
        resultCode: '00',
        reference: 'DK-REF-001',
        signature: validSig
      })
    });
    const okJson = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okJson.success, true);

    const updated = await db.bookings.findById(booking.id);
    assert.equal(updated.status, 'CONFIRMED');
    assert.equal(updated.payment.status, 'PAID');
    assert.ok(updated.ticket && updated.ticket.pin_code && updated.ticket.qr_token);
  });
});
