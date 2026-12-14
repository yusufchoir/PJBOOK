const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');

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

  it('allows ADMIN to create, update, remote-open, and delete multi-brand access door devices (Dahua, Hikvision, Generic)', async () => {
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@patrabooking.com', password: 'admin123' })
    });
    const { token: adminToken } = await adminLogin.json();

    const custLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'budi@gmail.com', password: 'admin123' })
    });
    const { token: custToken } = await custLogin.json();

    // Customer cannot add device
    const custCreate = await fetch(`${baseUrl}/api/iot/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ name: 'Unauthorized Door', device_type: 'DAHUA', ip_address: '192.168.1.200' })
    });
    assert.equal(custCreate.status, 403);

    // Admin adds Dahua access door
    const createRes = await fetch(`${baseUrl}/api/iot/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Pintu Dahua Futsal 1',
        device_type: 'DAHUA',
        model: 'ASI1212D',
        ip_address: '192.168.1.201',
        isapi_port: 80,
        door_no: 1,
        api_key: 'super_secret_device_pass'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.success, true);
    assert.equal(created.data.device_type, 'DAHUA');
    assert.equal('api_key' in created.data, false);
    const devId = created.data.id;

    // Admin triggers remote-door on Dahua device
    const openRes = await fetch(`${baseUrl}/api/iot/hikvision/remote-door`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ device_id: devId, command: 'open' })
    });
    assert.equal(openRes.status, 200);
    const openBody = await openRes.json();
    assert.equal(openBody.success, true);
    assert.equal(openBody.device_type, 'DAHUA');

    // Admin updates device to GENERIC_HTTP
    const updRes = await fetch(`${baseUrl}/api/iot/devices/${encodeURIComponent(devId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Pintu Generic Baru', device_type: 'GENERIC_HTTP' })
    });
    assert.equal(updRes.status, 200);
    const updBody = await updRes.json();
    assert.equal(updBody.data.device_type, 'GENERIC_HTTP');
    assert.equal(updBody.data.name, 'Pintu Generic Baru');

    // Admin deletes device
    const delRes = await fetch(`${baseUrl}/api/iot/devices/${encodeURIComponent(devId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(delRes.status, 200);
  });

  it('probes TCP connectivity and reports accurate ONLINE / OFFLINE status for access door devices', async () => {
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@patrabooking.com', password: 'admin123' })
    });
    const { token: adminToken } = await adminLogin.json();

    // Start a local mock TCP server to simulate an ONLINE access door device
    const mockDoor = net.createServer((socket) => socket.end());
    await new Promise((resolve) => mockDoor.listen(0, '127.0.0.1', resolve));
    const { port: onlinePort } = mockDoor.address();

    let onlineId;
    let offlineId;
    try {
      const onlineCreate = await fetch(`${baseUrl}/api/iot/devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: 'Mock Online Door',
          device_type: 'HIKVISION',
          ip_address: '127.0.0.1',
          isapi_port: onlinePort,
          api_key: 'secret_online'
        })
      });
      assert.equal(onlineCreate.status, 201);
      const onlineBody = await onlineCreate.json();
      onlineId = onlineBody.data.id;
      assert.equal(onlineBody.data.status, 'ONLINE');
      assert.equal(onlineBody.data.is_online, true);
      assert.equal('api_key' in onlineBody.data, false);

      const offlineCreate = await fetch(`${baseUrl}/api/iot/devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: 'Mock Offline Door',
          device_type: 'DAHUA',
          ip_address: '127.0.0.1',
          isapi_port: 1,
          api_key: 'secret_offline'
        })
      });
      assert.equal(offlineCreate.status, 201);
      const offlineBody = await offlineCreate.json();
      offlineId = offlineBody.data.id;
      assert.equal(offlineBody.data.status, 'OFFLINE');
      assert.equal(offlineBody.data.is_online, false);

      // POST /api/iot/devices/check-status probes all devices
      const checkRes = await fetch(`${baseUrl}/api/iot/devices/check-status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      assert.equal(checkRes.status, 200);
      const checkBody = await checkRes.json();
      assert.equal(checkBody.success, true);
      const onlineDev = checkBody.data.find((d) => d.id === onlineId);
      const offlineDev = checkBody.data.find((d) => d.id === offlineId);
      assert.equal(onlineDev.status, 'ONLINE');
      assert.equal(onlineDev.is_online, true);
      assert.equal(typeof onlineDev.latency_ms, 'number');
      assert.equal(offlineDev.status, 'OFFLINE');
      assert.equal(offlineDev.is_online, false);
      assert.equal('api_key' in onlineDev, false);

      // GET /api/iot/devices?probe=true also probes
      const probeGetRes = await fetch(`${baseUrl}/api/iot/devices?probe=true`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      assert.equal(probeGetRes.status, 200);
      const probeGetBody = await probeGetRes.json();
      const probedOnline = probeGetBody.data.find((d) => d.id === onlineId);
      assert.equal(probedOnline.status, 'ONLINE');
    } finally {
      await new Promise((resolve) => mockDoor.close(resolve));
      if (onlineId) {
        await fetch(`${baseUrl}/api/iot/devices/${encodeURIComponent(onlineId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` }
        });
      }
      if (offlineId) {
        await fetch(`${baseUrl}/api/iot/devices/${encodeURIComponent(offlineId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` }
        });
      }
    }
  });
});
