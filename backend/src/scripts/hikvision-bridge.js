/**
 * =============================================================================
 * PATRABOOKING LOCAL HIKVISION SYNC BRIDGE
 * =============================================================================
 * Menghubungkan server Cloud (mis. https://meetpod.moorartap.sbs) ke mesin
 * fisik Hikvision DS-K1T342MFX di jaringan LAN lokal (mis. 10.2.11.20)
 * tanpa memerlukan IP publik atau port forwarding pada router kantor.
 *
 * Cara kerja:
 * 1. Setiap 8 detik mengambil daftar booking CONFIRMED & member AKTIF dari Cloud.
 * 2. Tiket aktif (belum expired) otomatis dikirim ke mesin Hikvision (QR + PIN).
 * 3. Tiket yang sudah lewat masa aktif atau dihapus di Cloud otomatis dihapus
 *    dari mesin Hikvision (tidak menyentuh data karyawan permanen mesin).
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const hikvisionService = require('../services/hikvisionService');

const CLOUD_URL = (process.env.CLOUD_API_URL || 'https://meetpod.moorartap.sbs').replace(/\/+$/, '');
const CLOUD_EMAIL = process.env.CLOUD_ADMIN_EMAIL || 'superadmin@patrabooking.com';
const CLOUD_PASSWORD = process.env.CLOUD_ADMIN_PASSWORD || 'admin123';
const POLL_MS = Math.max(3000, Number(process.env.BRIDGE_POLL_MS || 8000));
const STATE_FILE = path.join(__dirname, '../../.bridge-state.json');

const DEVICE = {
  id: 'IOT-GATE-PADL-01',
  ip_address: process.env.HIKVISION_IP || '10.2.11.20',
  isapi_port: Number(process.env.HIKVISION_PORT || 80),
  isapi_username: process.env.HIKVISION_USER || 'admin',
  api_key: process.env.HIKVISION_PASSWORD || ''
};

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

const state = loadState();
let isRunningCycle = false;

async function syncOnce() {
  if (isRunningCycle) return;
  isRunningCycle = true;

  try {
    const nowLocal = getNowLocalStr();
    const todayStr = getTodayStr();
    let stateChanged = false;

    // 1. Ambil seluruh booking dari Cloud
    const bookingsRes = await cloudGet('/api/bookings');
    const allBookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
    const activeBookingIds = new Set();

    for (const b of allBookings) {
      if (b.status !== 'CONFIRMED') continue;
      // Hanya cek booking hari ini atau masa depan (atau yang masih ada di state)
      if (b.booking_date < todayStr && !state.bookings[b.id]) continue;

      let detail;
      try {
        const dRes = await cloudGet(`/api/bookings/${encodeURIComponent(b.id)}`);
        detail = dRes.data;
      } catch (err) {
        continue;
      }

      const ticket = detail?.ticket;
      if (!ticket || !ticket.pin_code || !ticket.qr_token) continue;

      const validUntil = String(ticket.valid_until || '').replace('T', ' ').slice(0, 19);
      const isExpired = validUntil && validUntil < nowLocal;

      if (isExpired) {
        continue;
      }

      activeBookingIds.add(b.id);
      const sig = `${ticket.pin_code}|${ticket.qr_token}|${ticket.valid_from}|${ticket.valid_until}`;
      if (state.bookings[b.id]?.sig === sig) {
        continue; // Sudah tersinkron
      }

      const prov = await hikvisionService.provisionTicketToTerminal(DEVICE, detail, ticket);
      if (prov && prov.synced) {
        state.bookings[b.id] = {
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
          `[Bridge] ✅ SYNCED Booking ${b.id} (${detail.customer_name}) -> PIN ${ticket.pin_code} | QR ${ticket.qr_token} ke ${DEVICE.ip_address}`
        );
      } else {
        console.warn(`[Bridge] ⚠️ Gagal sinkron booking ${b.id} ke ${DEVICE.ip_address}:`, prov?.user_sync?.error || prov?.user_sync?.statusCode);
      }
    }

    // 2. Auto-cleanup booking yang sudah expired / dihapus dari Cloud
    for (const [bookingId, info] of Object.entries(state.bookings)) {
      if (!activeBookingIds.has(bookingId)) {
        const rm = await hikvisionService.removeEmployeeFromTerminal(DEVICE, info.employeeNo);
        if (rm && rm.removed) {
          console.log(`[Bridge] 🧹 REMOVED Expired/Deleted Booking ${bookingId} (PIN/Emp ${info.employeeNo}) dari ${DEVICE.ip_address}`);
          delete state.bookings[bookingId];
          stateChanged = true;
        }
      }
    }

    // 3. Sinkronisasi Member Bulanan AKTIF
    try {
      const membersRes = await cloudGet('/api/members');
      const allMembers = Array.isArray(membersRes.data) ? membersRes.data : [];
      const activeMemberIds = new Set();

      for (const m of allMembers) {
        if (m.status !== 'ACTIVE' || !m.end_date || String(m.end_date).slice(0, 10) < todayStr) {
          continue;
        }
        activeMemberIds.add(String(m.id));
        const sig = `${m.pin_code}|${m.member_code}|${m.end_date}|${m.status}`;
        if (state.members[String(m.id)]?.sig === sig) continue;

        const prov = await hikvisionService.provisionMemberToTerminal(DEVICE, m);
        if (prov && prov.synced) {
          state.members[String(m.id)] = {
            employeeNo: prov.employeeNo,
            name: m.name,
            pin_code: m.pin_code,
            end_date: m.end_date,
            sig,
            synced_at: nowLocal
          };
          stateChanged = true;
          console.log(`[Bridge] ✅ SYNCED Member ${m.member_code} (${m.name}) ke ${DEVICE.ip_address}`);
        }
      }

      for (const [memberId, info] of Object.entries(state.members)) {
        if (!activeMemberIds.has(memberId)) {
          const rm = await hikvisionService.removeEmployeeFromTerminal(DEVICE, info.employeeNo);
          if (rm && rm.removed) {
            console.log(`[Bridge] 🧹 REMOVED Expired Member #${memberId} (${info.employeeNo}) dari ${DEVICE.ip_address}`);
            delete state.members[memberId];
            stateChanged = true;
          }
        }
      }
    } catch (memErr) {
      // Abaikan jika endpoint member tidak tersedia
    }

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
  console.log('🌉 PatraBooking Local Hikvision Sync Bridge AKTIF!');
  console.log('------------------------------------------------------------------');
  console.log(`☁️  Cloud Server   : ${CLOUD_URL}`);
  console.log(`🚪 Mesin Hikvision : ${DEVICE.ip_address}:${DEVICE.isapi_port} (User: ${DEVICE.isapi_username})`);
  console.log(`⏱️  Interval Sync  : Setiap ${POLL_MS / 1000} detik`);
  console.log('==================================================================\n');

  await syncOnce();
  setInterval(syncOnce, POLL_MS);
}

start();
