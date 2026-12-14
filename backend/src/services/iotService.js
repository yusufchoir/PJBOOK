const db = require('../db');
const hikvisionService = require('./hikvisionService');
const { ACCESS_STATUS, ACCESS_METHOD } = require('../config/constants');

class IoTService {
  /**
   * Logika Inti Validasi Akses Pintu Hikvision DS-K1T342MFX (ISAPI & HTTP Listening Webhook)
   */
  async validateAccess({
    device_id,
    ip_address,
    access_method,
    credential,
    device_key,
    require_device_key = true,
    bypass_time_window = false
  }) {
    const now = new Date();
    const maskedCredential = credential && credential.length > 4 
      ? credential.slice(0, 3) + '***' + credential.slice(-2) 
      : '***';

    // 1. Verifikasi Terminal Hikvision DS-K1T342MFX (berdasarkan device_id atau ip_address)
    let device = device_id ? await db.iotDevices.findById(device_id) : null;
    if (!device && ip_address) {
      device = await db.iotDevices.findByIp(ip_address);
    }

    if (!device) {
      const log = await db.iotLogs.create({
        device_id: device_id || ip_address || 'UNKNOWN_HIKVISION',
        access_method: access_method || 'PIN',
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'DEVICE_NOT_REGISTERED',
        relay_triggered: false
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        message: 'Terminal Hikvision DS-K1T342MFX tidak terdaftar dalam sistem.',
        denial_reason: 'DEVICE_NOT_REGISTERED',
        log_id: log.id
      };
    }

    const resolvedDeviceId = device.id;

    // Update status & heartbeat terminal Hikvision DS-K1T342MFX
    await db.iotDevices.updateHeartbeat(resolvedDeviceId, ip_address);

    // Cek API Key perangkat (wajib untuk request non-staff/mesin langsung)
    const cleanDeviceKey = device_key ? String(device_key).trim() : '';
    if (device.api_key && ((require_device_key && !cleanDeviceKey) || (cleanDeviceKey && cleanDeviceKey !== device.api_key))) {
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'INVALID_DEVICE_API_KEY',
        relay_triggered: false
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        message: 'Kunci otorisasi terminal Hikvision DS-K1T342MFX tidak valid.',
        denial_reason: 'INVALID_DEVICE_API_KEY'
      };
    }

    // 2. Cari Tiket berdasarkan QR Token (CardNo) atau PIN 6 Digit (Password / CardNo)
    let ticket = null;
    const cleanCredential = (credential || '').trim();

    if (access_method === ACCESS_METHOD.QR_CODE) {
      ticket = await db.tickets.findByQrToken(cleanCredential);
      // Fallback: jika kamera/scanner mengirim PIN 6 digit sebagai cardNo
      if (!ticket && /^\d{6}$/.test(cleanCredential)) {
        ticket = await db.tickets.findByPinCode(cleanCredential);
      }
    } else {
      ticket = await db.tickets.findByPinCode(cleanCredential);
      if (!ticket && cleanCredential.startsWith('PATRA-')) {
        ticket = await db.tickets.findByQrToken(cleanCredential);
      }
    }

    if (!ticket) {
      const court = await db.courts.findById(device.court_id);
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: access_method === ACCESS_METHOD.QR_CODE ? 'QR_CODE_INVALID' : 'PIN_NOT_FOUND',
        relay_triggered: false,
        court_name: court ? court.name : 'Unknown Court'
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        device_model: device.model || 'DS-K1T342MFX',
        message: access_method === ACCESS_METHOD.QR_CODE
          ? 'QR Code tiket tidak ditemukan atau tidak valid pada terminal DS-K1T342MFX.'
          : 'PIN 6 Digit salah atau tidak terdaftar pada terminal DS-K1T342MFX.',
        denial_reason: access_method === ACCESS_METHOD.QR_CODE ? 'QR_CODE_INVALID' : 'PIN_NOT_FOUND'
      };
    }

    // 3. Ambil data Booking & Lapangan terkait
    const booking = await db.bookings.findById(ticket.booking_id);
    const court = await db.courts.findById(ticket.court_id);

    // 4. Cek apakah tiket di-scan di terminal pintu lapangan yang benar
    if (device.court_id && Number(ticket.court_id) !== Number(device.court_id)) {
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        booking_id: booking ? booking.id : null,
        ticket_id: ticket.id,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'WRONG_COURT_GATE',
        relay_triggered: false,
        customer_name: booking ? booking.customer_name : null,
        court_name: court ? court.name : 'Unknown Court'
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        device_model: device.model || 'DS-K1T342MFX',
        message: `Tiket Anda untuk ${court ? court.name : 'lapangan lain'}. Terminal DS-K1T342MFX ini khusus untuk lapangan berbeda.`,
        denial_reason: 'WRONG_COURT_GATE'
      };
    }

    // 5. Cek Status Booking (Harus CONFIRMED)
    if (!booking || (booking.status !== 'CONFIRMED' && booking.status !== 'COMPLETED')) {
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        booking_id: booking ? booking.id : null,
        ticket_id: ticket.id,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'BOOKING_NOT_ACTIVE',
        relay_triggered: false,
        customer_name: booking ? booking.customer_name : null,
        court_name: court ? court.name : null
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        device_model: device.model || 'DS-K1T342MFX',
        message: 'Status pemesanan belum terkonfirmasi / pembayaran belum lunas.',
        denial_reason: 'BOOKING_NOT_ACTIVE'
      };
    }

    // 6. Validasi Jendela Waktu Akses (kecuali jika mode uji PIN instan / bypass_time_window aktif)
    const validFrom = new Date(ticket.valid_from);
    const validUntil = new Date(ticket.valid_until);

    if (!bypass_time_window && now < validFrom) {
      const minutesEarly = Math.round((validFrom.getTime() - now.getTime()) / 60000);
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        booking_id: booking.id,
        ticket_id: ticket.id,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'TOO_EARLY',
        relay_triggered: false,
        customer_name: booking.customer_name,
        court_name: court ? court.name : null
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        device_model: device.model || 'DS-K1T342MFX',
        message: `Akses belum dibuka. Pintu otomatis dapat dibuka ${minutesEarly} menit lagi (15 menit sebelum sesi ${booking.start_time.slice(0,5)}).`,
        denial_reason: 'TOO_EARLY',
        valid_from: ticket.valid_from
      };
    }

    if (!bypass_time_window && now > validUntil) {
      await db.iotLogs.create({
        device_id: resolvedDeviceId,
        booking_id: booking.id,
        ticket_id: ticket.id,
        access_method,
        credential_used: maskedCredential,
        status: ACCESS_STATUS.DENIED,
        denial_reason: 'EXPIRED_SESSION',
        relay_triggered: false,
        customer_name: booking.customer_name,
        court_name: court ? court.name : null
      });

      return {
        status: ACCESS_STATUS.DENIED,
        relay_trigger: false,
        open_duration_ms: 0,
        device_model: device.model || 'DS-K1T342MFX',
        message: `Waktu bermain (${booking.start_time.slice(0,5)} - ${booking.end_time.slice(0,5)}) telah berakhir. Aktifkan 'Mode Uji PIN Instan' jika ingin menguji PIN di luar jam sesi.`,
        denial_reason: 'EXPIRED_SESSION',
        valid_until: ticket.valid_until
      };
    }

    // 7. SEMUA SYARAT TERPENUHI: IZINKAN AKSES & PICU RELAY PINTU HIKVISION DS-K1T342MFX VIA ISAPI!
    await db.tickets.recordAccess(ticket.id);

    const relayDuration = device.relay_duration_ms || 5000;
    const isapiResult = await hikvisionService.remoteControlDoor(device, 'open');

    await db.iotLogs.create({
      device_id: resolvedDeviceId,
      booking_id: booking.id,
      ticket_id: ticket.id,
      access_method,
      credential_used: maskedCredential,
      status: ACCESS_STATUS.GRANTED,
      denial_reason: null,
      relay_triggered: true,
      customer_name: booking.customer_name,
      court_name: court ? court.name : 'Lapangan Patra'
    });

    const remainingMinutes = Math.max(0, Math.round((validUntil.getTime() - now.getTime()) / 60000));

    return {
      status: ACCESS_STATUS.GRANTED,
      relay_trigger: true,
      open_duration_ms: relayDuration,
      device_id: resolvedDeviceId,
      device_model: device.model || 'DS-K1T342MFX',
      isapi_door_trigger: isapiResult,
      message: `Akses Diterima di Hikvision DS-K1T342MFX! Selamat bermain, ${booking.customer_name}.`,
      customer_name: booking.customer_name,
      court_name: court ? court.name : 'Lapangan Patra',
      booking_id: booking.id,
      valid_until: ticket.valid_until,
      remaining_time_minutes: remainingMinutes
    };
  }
}

module.exports = new IoTService();
