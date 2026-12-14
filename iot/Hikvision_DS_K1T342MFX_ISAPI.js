/**
 * =============================================================================
 * PATRABOOKING - Hikvision DS-K1T342MFX Standalone ISAPI Test & Provisioning CLI
 * =============================================================================
 * Model Perangkat : Hikvision DS-K1T342MFX (MinMoe Value Series Face/Mifare/FP/QR/PIN)
 * Protokol        : Hikvision ISAPI over HTTP Digest Authentication + HTTP Listening
 *
 * Fitur Script Ini:
 * 1. Cek Koneksi & Info Perangkat DS-K1T342MFX (/ISAPI/System/deviceInfo)
 * 2. Push User + Jadwal Booking Valid (/ISAPI/AccessControl/UserInfo/SetUp?format=json)
 * 3. Push QR Code & PIN 6 Digit sebagai CardNo (/ISAPI/AccessControl/CardInfo/SetUp?format=json)
 * 4. Trigger Buka Relay Pintu Door 1 (/ISAPI/AccessControl/RemoteControl/door/1)
 * 5. Simulasi Pengiriman Event HTTP Listening (AccessControllerEvent) ke Backend
 * =============================================================================
 */

const hikvisionService = require('../backend/src/services/hikvisionService');

// Konfigurasi Terminal Hikvision DS-K1T342MFX
const TERMINAL_CONFIG = {
  id: 'IOT-GATE-PADL-01',
  name: 'Hikvision DS-K1T342MFX - Gate Lapangan Padel',
  model: 'DS-K1T342MFX',
  ip_address: process.env.HIKVISION_IP || '10.2.11.20',
  isapi_port: Number(process.env.HIKVISION_PORT || 80),
  isapi_username: process.env.HIKVISION_USER || 'admin',
  api_key: process.env.HIKVISION_PASSWORD || '',
  door_no: 1,
  relay_duration_ms: 5000
};

async function runDemo() {
  if (!TERMINAL_CONFIG.api_key) {
    console.warn('[PERINGATAN] HIKVISION_PASSWORD belum disetel pada environment variable.');
  }
  console.log('===================================================================');
  console.log(' HIKVISION DS-K1T342MFX - ISAPI INTEGRATION DIAGNOSTIC TOOL');
  console.log(` Target Terminal : ${TERMINAL_CONFIG.name} (${TERMINAL_CONFIG.ip_address})`);
  console.log('===================================================================\n');

  // 1. Provisioning sampel tiket booking ke terminal DS-K1T342MFX
  const sampleBooking = {
    id: 'PB-20261105-001',
    customer_name: 'Ahmad Dhani',
    court_id: 1
  };

  const now = new Date();
  const sampleTicket = {
    id: 'TCK-20261105-001',
    qr_token: 'PATRA-BADM01-TCK98217',
    pin_code: '829145',
    valid_from: new Date(now.getTime() - 15 * 60000).toISOString(),
    valid_until: new Date(now.getTime() + 120 * 60000).toISOString()
  };

  console.log('[1/2] Menyinkronkan User, Jadwal Booking, QR Token & PIN 6 Digit ke DS-K1T342MFX...');
  const syncRes = await hikvisionService.provisionTicketToTerminal(
    TERMINAL_CONFIG,
    sampleBooking,
    sampleTicket
  );
  console.log(JSON.stringify(syncRes, null, 2));

  // 2. Uji Remote Door Open (Relay COM/NO/NC Door 1)
  console.log('\n[2/2] Mengirim Perintah Remote Open Door 1 ke Hikvision DS-K1T342MFX...');
  const doorRes = await hikvisionService.remoteControlDoor(TERMINAL_CONFIG, 'open', 1);
  console.log(JSON.stringify(doorRes, null, 2));
}

if (require.main === module) {
  runDemo().catch(console.error);
}

module.exports = { TERMINAL_CONFIG, runDemo };

