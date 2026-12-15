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

describe('Security, Auth & RBAC', () => {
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

  async function loginAs(email, password = 'admin123') {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    return body.token;
  }

  it('GET /api/status reports explicit in-memory database warning and flags', async () => {
    const res = await fetch(`${baseUrl}/api/status`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ONLINE');
    assert.equal(body.database.mode, 'memory');
    assert.equal(body.database.connected, false);
    assert.ok(body.database.warning && body.database.warning.length > 0);
    assert.equal(typeof body.demoMode, 'boolean');
    assert.equal(typeof body.paymentSimulationEnabled, 'boolean');
    assert.equal(typeof body.telegramConfigured, 'boolean');
  });

  it('rejects unauthenticated requests on all sensitive endpoints with 401', async () => {
    const cases = [
      ['POST', '/api/iot/hikvision/remote-door', { device_id: 'IOT-GATE-PADL-01' }],
      ['POST', '/api/iot/hikvision/sync-ticket', { booking_id: 'PB-1' }],
      ['GET', '/api/iot/devices'],
      ['GET', '/api/iot/logs'],
      ['GET', '/api/members'],
      ['GET', '/api/members/1'],
      ['POST', '/api/bookings', { court_id: 1 }],
      ['GET', '/api/bookings/PB-1'],
      ['POST', '/api/payments/PAY-1/simulate-pay', {}]
    ];

    for (const [method, path, body] of cases) {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined
      });
      assert.equal(res.status, 401, `Expected 401 for ${method} ${path}, got ${res.status}`);
    }
  });

  it('enforces RBAC between CUSTOMER and ADMIN and strips device api_key', async () => {
    const customerToken = await loginAs('budi@gmail.com');
    const adminToken = await loginAs('admin@patrabooking.com');

    // CUSTOMER blocked from staff endpoints
    const custChecks = [
      ['POST', '/api/iot/hikvision/remote-door', { device_id: 'IOT-GATE-PADL-01' }],
      ['POST', '/api/iot/hikvision/sync-ticket', { booking_id: 'PB-1' }],
      ['GET', '/api/iot/devices'],
      ['GET', '/api/members'],
      ['GET', '/api/reports/dashboard-stats']
    ];
    for (const [method, path, body] of custChecks) {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${customerToken}`,
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      });
      assert.equal(res.status, 403, `Expected 403 for CUSTOMER on ${method} ${path}, got ${res.status}`);
    }

    // ADMIN allowed on members & devices (with api_key stripped), blocked on superadmin-only
    const memRes = await fetch(`${baseUrl}/api/members`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(memRes.status, 200);

    const devRes = await fetch(`${baseUrl}/api/iot/devices`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(devRes.status, 200);
    const devBody = await devRes.json();
    assert.ok(devBody.data.length > 0);
    for (const dev of devBody.data) {
      assert.equal('api_key' in dev, false, 'api_key must be stripped from /api/iot/devices response');
    }

    for (const path of ['/api/users', '/api/iot/logs']) {
      const res = await fetch(`${baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      assert.equal(res.status, 403, `Expected 403 for ADMIN on ${path}`);
    }
  });

  it('blocks Google login escalation to staff accounts and disables Google demo in production', async () => {
    const escRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@patrabooking.com', name: 'Attacker' })
    });
    assert.equal(escRes.status, 403);

    const prevNodeEnv = process.env.NODE_ENV;
    const prevAllowDemo = process.env.ALLOW_DEMO_LOGIN;
    try {
      process.env.NODE_ENV = 'production';
      process.env.ALLOW_DEMO_LOGIN = 'false';

      const prodRes = await fetch(`${baseUrl}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'newcustomer@gmail.com', name: 'Customer' })
      });
      assert.equal(prodRes.status, 403);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevAllowDemo === undefined) {
        delete process.env.ALLOW_DEMO_LOGIN;
      } else {
        process.env.ALLOW_DEMO_LOGIN = prevAllowDemo;
      }
    }
  });

  it('allows authenticated customer to update WhatsApp phone, home address, and password via PUT /api/auth/profile', async () => {
    const email = `profile_${Date.now()}@example.com`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Pelanggan Setting',
        email,
        password: 'password123',
        phone: '0811111111'
      })
    });
    assert.equal(regRes.status, 201);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password123' })
    });
    const { token } = await loginRes.json();

    // Wrong current password -> 400
    const badPassRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        phone: '0822222222',
        address: 'Jl. Merdeka No. 10, Jakarta',
        current_password: 'wrongpassword',
        new_password: 'newpassword123'
      })
    });
    assert.equal(badPassRes.status, 400);

    // Valid update (phone + address + password) -> 200
    const okRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        phone: '0822222222',
        address: 'Jl. Merdeka No. 10, Jakarta',
        current_password: 'password123',
        new_password: 'newpassword123'
      })
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.user.phone, '0822222222');
    assert.equal(okBody.user.address, 'Jl. Merdeka No. 10, Jakarta');

    // Login with new password succeeds
    const reloginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'newpassword123' })
    });
    assert.equal(reloginRes.status, 200);
    const reloginBody = await reloginRes.json();
    assert.equal(reloginBody.user.address, 'Jl. Merdeka No. 10, Jakarta');
  });
});
