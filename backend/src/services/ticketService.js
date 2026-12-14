const QRCode = require('qrcode');
const db = require('../db');
const hikvisionService = require('./hikvisionService');
const { SETTINGS } = require('../config/constants');

class TicketService {
  /**
   * Men-generate PIN 6 Digit Acak yang unik
   */
  generate6DigitPin() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Men-generate QR Token Unik
   */
  generateQrToken(courtCode, bookingId) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const cleanCourt = (courtCode || 'COURT').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return `PATRA-${cleanCourt}-${bookingId.slice(-6)}-${randomSuffix}`;
  }

  /**
   * Men-generate QR Code Image dalam format Base64 Data URL
   */
  async generateQrDataUrl(qrToken) {
    try {
      return await QRCode.toDataURL(qrToken, {
        errorCorrectionLevel: 'H',
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        },
        width: 250
      });
    } catch (err) {
      console.error('[QRCode Error]', err);
      return null;
    }
  }

  /**
   * Hitung jendela waktu aktif akses (15 menit sebelum hingga 10 menit setelah)
   * Menyimpan dalam format Local Time (WIB) tanpa konversi UTC agar jam di Hikvision tepat
   */
  calculateAccessWindow(bookingDate, startTime, endTime) {
    const sParts = String(startTime || '08:00:00').split(':');
    const eParts = String(endTime || '10:00:00').split(':');
    const dParts = String(bookingDate).split('-').map(Number);

    const startDateTime = new Date(dParts[0], dParts[1] - 1, dParts[2], Number(sParts[0]), Number(sParts[1]), 0);
    const endDateTime = new Date(dParts[0], dParts[1] - 1, dParts[2], Number(eParts[0]), Number(eParts[1]), 0);

    // valid_from = 15 menit sebelum waktu mulai (atau jam sekarang jika booking untuk hari ini agar bisa langsung diuji)
    let validFrom = new Date(startDateTime.getTime() - SETTINGS.ACCESS_GRACE_BEFORE_MINUTES * 60000);
    const todayStr = new Date().toISOString().split('T')[0];
    if (bookingDate === todayStr) {
      // Jika di hari yang sama, aktifkan mulai dari sekarang agar langsung bisa scan tanpa menunggu
      validFrom = new Date(Math.min(validFrom.getTime(), Date.now() - 60000));
    }

    // valid_until = waktu selesai + toleransi (atau minimal 4 jam dari sekarang jika hari ini)
    let validUntil = new Date(endDateTime.getTime() + SETTINGS.ACCESS_GRACE_AFTER_MINUTES * 60000);
    if (bookingDate === todayStr) {
      // Pastikan aktif hingga minimal 4 jam ke depan atau akhir hari ini untuk fleksibilitas uji coba di lapangan
      const minBuffer = new Date(Date.now() + 4 * 3600000);
      if (minBuffer > validUntil) {
        validUntil = minBuffer;
      }
    }

    const pad = (n) => String(n).padStart(2, '0');
    const toLocalSql = (d) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

    return {
      validFrom: toLocalSql(validFrom),
      validUntil: toLocalSql(validUntil)
    };
  }

  /**
   * Generate Tiket Akses Lengkap setelah Pembayaran Sukses
   */
  async createTicketForBooking(booking) {
    // Cek apakah tiket sudah pernah dibuat
    let existingTicket = await db.tickets.findByBookingId(booking.id);
    if (existingTicket) {
      const qrDataUrl = await this.generateQrDataUrl(existingTicket.qr_token);
      return { ...existingTicket, qrDataUrl };
    }

    const court = await db.courts.findById(booking.court_id);
    const { validFrom, validUntil } = this.calculateAccessWindow(
      booking.booking_date,
      booking.start_time,
      booking.end_time
    );

    const pinCode = 'QRONLY';
    const qrToken = this.generateQrToken(court ? court.code : 'CRT', booking.id);

    const newTicket = await db.tickets.create({
      id: `TCK-${Date.now().toString().slice(-6)}`,
      booking_id: booking.id,
      court_id: booking.court_id,
      qr_token: qrToken,
      pin_code: pinCode,
      valid_from: validFrom,
      valid_until: validUntil,
      is_active: true
    });

    const qrDataUrl = await this.generateQrDataUrl(qrToken);

    // Otomatis Provisioning (Push User, QR CardNo & Jadwal Valid) ke 1 Pintu Utama Hikvision DS-K1T342MFX (QR Code Only)
    let hikvisionSync = null;
    try {
      const device = (court && court.iot_device_id ? await db.iotDevices.findById(court.iot_device_id) : null)
        || (await db.iotDevices.findByCourtId(booking.court_id))
        || (await db.iotDevices.findAll())[0];
      if (device) {
        hikvisionSync = await hikvisionService.provisionTicketToTerminal(device, booking, newTicket);
      }
    } catch (syncErr) {
      console.error('[Hikvision DS-K1T342MFX Provision Error]', syncErr.message);
    }

    return { ...newTicket, qrDataUrl, hikvisionSync };
  }
}

module.exports = new TicketService();
