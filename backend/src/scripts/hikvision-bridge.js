/**
 * =============================================================================
 * PATRABOOKING LOCAL MULTI-DOOR HIKVISION SYNC BRIDGE
 * =============================================================================
 * Menghubungkan server Cloud (https://meetpod.moorartap.sbs) ke 1 atau BANYAK
 * mesin fisik Hikvision DS-K1T342MFX di jaringan LAN lokal secara DINAMIS
 * tanpa perlu deploy ulang Cloud maupun restart bridge!
 *
 * Cara kerja otomatis (setiap 8 detik):
 * 1. Mengambil daftar perangkat pintu (GET /api/iot/devices) & ruangan (GET /api/courts)
 *    langsung dari https://meetpod.moorartap.sbs/superadmin.
 * 2. Setiap booking CONFIRMED otomatis dikirim (QR + PIN) ke IP mesin Hikvision
 *    yang sesuai dengan Meeting Room-nya (atau semua pintu jika diaktifkan).
 * 3. Setiap kali Admin menambah/mengubah IP pintu di menu Pengaturan -> Perangkat IoT
 *    pada https://meetpod.moorartap.sbs/superadmin, bridge langsung mengenali IP baru
 *    tersebut secara otomatis tanpa deploy ulang.
 * 4. Booking/Member yang sudah expired atau dihapus di Cloud otomatis dibersihkan
 *    dari mesin Hikvision asalnya.
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const hikvisionService = require('../services/hikvisionService');

const CLOUD_URL = (process.env.CLOUD_API_URL || 'https://meetpod.moorartap.sbs').replace(/\/+$/, '');
const CLOUD_EMAIL = process.env.CLOUD_ADMIN_EMAIL || 'superadmin@patrabooking.com';
const CLOUD_PASSWORD = process.env.CLOUD_ADMIN_PASSWORD || 'admin123';
const POLL_MS = Math.max(3000, Number(process.env.BRIDGE_POLL_MS || 8000));
const DEFAULT_HIK_USER = process.env.HIKVISION_USER || 'admin';
const DEFAULT_HIK_PASS = process.env.HIKVISION_PASSWORD || 'Ind0nesia123';
const STATE_FILE = path.join(__dirname, '../../.bridge-state.json');

// Opsional: password berbeda per IP di .env, mis: HIKVISION_PASSWORDS_JSON={"10.2.11.20":"Pass1","10.2.11.21":"Pass2"}
function getPasswordForIp(ip) {
  try {
    if (process.env.HIKVISION_PASSWORDS_JSON) {
      const map = JSON.parse(process.env.HIKVISION_PASSWORDS_JSON);
      if (map && map[ip]) return map[ip];
    }
  } catch (_) {}
  return DEFAULT_HIK_PASS;
}

let authToken = null;

function pad(n) {
  return String(n).padStart(2, '0');
}

function getNowLocalStr() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function getTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      return {
        bookings: parsed.bookings || {},
        members: parsed.members || {}
      };
    }
  } catch (_) {}
  return { bookings: {}, members: {} };
}

function saveState(state) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Bridge State Save Warning]', err.message);
  }
}

async function loginCloud() {
  const res = await fetch(`${CLOUD_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: CLOUD_EMAIL, password: CLOUD_PASSWORD })
  });
  const data = await res.json();
  if (!res.ok || !data.success || !data.token) {
    throw new Error(`Login cloud gagal: ${data.message || `HTTP ${res.status}`}`);
  }
  authToken = data.token;
  console.log(`[Bridge] ✅ Login ke ${CLOUD_URL} berhasil (${CLOUD_EMAIL})`);
}

async function cloudGet(endpoint) {
  if (!authToken) await loginCloud();

  let res = await fetch(`${CLOUD_URL}${endpoint}`, {
    headers: { Authorization: `Bearer ${authToken}` }
  });

  if (res.status === 401 || res.status === 403) {
    await loginCloud();
    res = await fetch(`${CLOUD_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(`GET ${endpoint} gagal: ${data.message || `HTTP ${res.status}`}`);
  }
  return data;
}

function normalizeDevice(raw) {
  const ip = String(raw.ip_address || '').trim();
  return {
    id: raw.id || `DOOR-${ip}`,
    name: raw.name || ip,
    court_id: raw.court_id ? Number(raw.court_id) : null,
    ip_address: ip,
    isapi_port: Number(raw.isapi_port || 80),
    isapi_username: raw.isapi_username || DEFAULT_HIK_USER,
    api_key: raw.api_key || getPasswordForIp(ip)
  };
}

/**
 * Tentukan target mesin Hikvision untuk sebuah booking berdasarkan:
 * 1) court.iot_device_id -> device.id
 * 2) device.court_id === booking.court_id
 * 3) Fallback ke pintu pertama di daftar perangkat
 */
function resolveTargetDevice(booking, courts, devices) {
  if (!devices.length) return null;
  const court = courts.find(c => Number(c.id) === Number(booking.court_id));
  if (court && court.iot_device_id) {
    const byId = devices.find(d => d.id === court.iot_device_id);
    if (byId) return byId;
  }
  const byCourt = devices.find(d => d.court_id && Number(d.court_id) === Number(booking.court_id));
  if (byCourt) return byCourt;
  return devices[0];
}

const state = loadState();
let isRunningCycle = false;
let lastDeviceSummary = '';

async function syncOnce() {
  if (isRunningCycle) return;
  isRunningCycle = true;

  try {
    const nowLocal = getNowLocalStr();
    const todayStr = getTodayStr();
    let stateChanged = false;

    // 1. Ambil daftar perangkat pintu & ruangan terbaru langsung dari Cloud SuperAdmin
    const [devRes, courtRes, bookingsRes] = await Promise.all([
      cloudGet('/api/iot/devices'),
      cloudGet('/api/courts'),
      cloudGet('/api/bookings')
    ]);

    const devices = (Array.isArray(devRes.data) ? devRes.data : [])
      .filter(d => d && d.ip_address)
      .map(normalizeDevice);

    const courts = Array.isArray(courtRes.data) ? courtRes.data : [];
    const allBookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];

    const summary = devices.map(d => `${d.id}@${d.ip_address}:${d.isapi_port}`).join(', ');
    if (summary !== lastDeviceSummary) {
      lastDeviceSummary = summary;
      console.log(`[Bridge] 🚪 Daftar pintu aktif dari Cloud (${devices.length}): ${summary || '(kosong)'}`);
    }

    if (devices.length === 0) {
      return;
    }

    // 2. Sinkronisasi Booking CONFIRMED ke pintu yang sesuai
    const activeBookingKeys = new Set();

    for (const b of allBookings) {
      if (b.status !== 'CONFIRMED') continue;
      if (b.booking_date < todayStr) continue;

      const targetDevice = resolveTargetDevice(b, courts, devices);
      if (!targetDevice) continue;

      let detail;
      try {
        const dRes = await cloudGet(`/api/bookings/${encodeURIComponent(b.id)}`);
        detail = dRes.data;
      } catch (_) {
        continue;
      }

      const ticket = detail?.ticket;
      if (!ticket || !ticket.pin_code || !ticket.qr_token) continue;

      const validUntil = String(ticket.valid_until || '').replace('T', ' ').slice(0, 19);
      if (validUntil && validUntil < nowLocal) continue;

      const stateKey = `${b.id}@${targetDevice.ip_address}`;
      activeBookingKeys.add(stateKey);

      const sig = `${targetDevice.ip_address}|${ticket.pin_code}|${ticket.qr_token}|${ticket.valid_from}|${ticket.valid_until}`;
      if (state.bookings[stateKey]?.sig === sig) continue;

      const prov = await hikvisionService.provisionTicketToTerminal(targetDevice, detail, ticket);
      if (prov && prov.synced) {
        state.bookings[stateKey] = {
          booking_id: b.id,
          device_id: targetDevice.id,
          ip_address: targetDevice.ip_address,
          isapi_port: targetDevice.isapi_port,
          isapi_username: targetDevice.isapi_username,
          employeeNo: prov.employeeNo,
          customer_name: detail.customer_name,
          pin_code: ticket.pin_code,
          qr_token: ticket.qr_token,
          valid_until: validUntil,
          sig,
          synced_at: nowLocal
        };
        stateChanged = true;
        console.log(
          `[Bridge] ✅ SYNCED Booking ${b.id} (${detail.customer_name}) -> ${targetDevice.id} (${targetDevice.ip_address}) | PIN ${ticket.pin_code} | QR ${ticket.qr_token}`
        );
      } else {
        console.warn(
          `[Bridge] ⚠️ Gagal sinkron booking ${b.id} ke ${targetDevice.ip_address}:`,
          prov?.user_sync?.error || prov?.user_sync?.statusCode
        );
      }
    }

    // 3. Auto-cleanup booking expired / dihapus / dipindah pintu
    for (const [stateKey, info] of Object.entries(state.bookings)) {
      if (!activeBookingKeys.has(stateKey)) {
        const dev = devices.find(d => d.ip_address === info.ip_address) || normalizeDevice({
          id: info.device_id,
          ip_address: info.ip_address || process.env.HIKVISION_IP || '10.2.11.20',
          isapi_port: info.isapi_port || 80,
          isapi_username: info.isapi_username || DEFAULT_HIK_USER
        });
        const rm = await hikvisionService.revokeTicketFromTerminal(dev, info.employeeNo);
        if (rm && rm.ok && !rm.simulated) {
          console.log(`[Bridge] 🧹 REMOVED Booking ${info.booking_id || stateKey} (Emp ${info.employeeNo}) dari ${dev.ip_address}`);
          delete state.bookings[stateKey];
          stateChanged = true;
        }
      }
    }

    // 4. Sinkronisasi Member Bulanan AKTIF ke semua pintu aktif
    try {
      const membersRes = await cloudGet('/api/members');
      const allMembers = Array.isArray(membersRes.data) ? membersRes.data : [];
      const activeMemberKeys = new Set();

      for (const m of allMembers) {
        if (m.status !== 'ACTIVE' || !m.end_date || String(m.end_date).slice(0, 10) < todayStr) continue;
        for (const dev of devices) {
          const mKey = `${m.id}@${dev.ip_address}`;
          activeMemberKeys.add(mKey);
          const sig = `${dev.ip_address}|${m.pin_code}|${m.member_code}|${m.end_date}|${m.status}`;
          if (state.members[mKey]?.sig === sig) continue;

          const prov = await hikvisionService.provisionMemberToTerminal(dev, m);
          if (prov && prov.synced) {
            state.members[mKey] = {
              member_id: m.id,
              ip_address: dev.ip_address,
              isapi_port: dev.isapi_port,
              isapi_username: dev.isapi_username,
              employeeNo: prov.employeeNo,
              name: m.name,
              pin_code: m.pin_code,
              end_date: m.end_date,
              sig,
              synced_at: nowLocal
            };
            stateChanged = true;
            console.log(`[Bridge] ✅ SYNCED Member ${m.member_code} (${m.name}) -> ${dev.ip_address}`);
          }
        }
      }

      for (const [mKey, info] of Object.entries(state.members)) {
        if (!activeMemberKeys.has(mKey)) {
          const dev = devices.find(d => d.ip_address === info.ip_address) || normalizeDevice({
            ip_address: info.ip_address || process.env.HIKVISION_IP || '10.2.11.20',
            isapi_port: info.isapi_port || 80,
            isapi_username: info.isapi_username || DEFAULT_HIK_USER
          });
          const rm = await hikvisionService.revokeTicketFromTerminal(dev, info.employeeNo);
          if (rm && rm.ok && !rm.simulated) {
            console.log(`[Bridge] 🧹 REMOVED Expired Member ${mKey} (${info.employeeNo}) dari ${dev.ip_address}`);
            delete state.members[mKey];
            stateChanged = true;
          }
        }
      }
    } catch (_) {}

    if (stateChanged) {
      saveState(state);
    }
  } catch (err) {
    console.warn(`[Bridge Warning] ${err.message}`);
  } finally {
    isRunningCycle = false;
  }
}

async function start() {
  console.log('\n==================================================================');
  console.log('🌉 PatraBooking Multi-Door Local Hikvision Sync Bridge AKTIF!');
  console.log('------------------------------------------------------------------');
  console.log(`☁️  Cloud Server   : ${CLOUD_URL}`);
  console.log(`🚪 Mode Perangkat  : DINAMIS (Otomatis baca semua IP pintu dari SuperAdmin Cloud)`);
  console.log(`⏱️  Interval Sync  : Setiap ${POLL_MS / 1000} detik`);
  console.log('==================================================================\n');

  await syncOnce();
  setInterval(syncOnce, POLL_MS);
}

start();
