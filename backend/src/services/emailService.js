const nodemailer = require('nodemailer');

/**
 * =============================================================================
 * EMAIL NOTIFICATION & 15-MINUTE MEETING ROOM REMINDER SERVICE (SMTP / Nodemailer)
 * =============================================================================
 * Mengirim email notifikasi otomatis ke email pelanggan yang terdaftar saat booking
 * bahwa penggunaan ruang meeting akan berakhir dalam waktu 15 menit lagi.
 *
 * Konfigurasi dapat diatur melalui:
 *   1. Panel Super Admin -> Pengaturan -> Notifikasi Email SMTP (disimpan di DB)
 *   2. Variabel environment (.env):
 *      SMTP_HOST=smtp.gmail.com
 *      SMTP_PORT=587
 *      SMTP_SECURE=false
 *      SMTP_USER=emailanda@gmail.com
 *      SMTP_PASS=app_password_gmail_16_digit
 *      SMTP_FROM="PJBOOKING Patra Jasa <emailanda@gmail.com>"
 */
class EmailService {
  constructor() {
    this.dbConfig = null;
  }

  async loadFromDb(db) {
    try {
      if (db && db.settings && typeof db.settings.get === 'function') {
        const saved = await db.settings.get('smtp_config');
        if (saved && typeof saved === 'object') {
          this.dbConfig = saved;
          return saved;
        }
      }
    } catch (err) {
      console.warn('[EmailService] Gagal memuat konfigurasi SMTP dari DB:', err.message);
    }
    return null;
  }

  getEnvConfig() {
    return {
      enabled: true,
      smtp_host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
      smtp_port: Number(process.env.SMTP_PORT || 587),
      smtp_secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT || 587) === 465,
      smtp_user: (process.env.SMTP_USER || '').trim(),
      smtp_pass: (process.env.SMTP_PASS || '').trim(),
      smtp_from: (process.env.SMTP_FROM || '').trim()
    };
  }

  getConfig() {
    const envCfg = this.getEnvConfig();
    const dbCfg = this.dbConfig;

    if (dbCfg && typeof dbCfg === 'object') {
      const port = Number(dbCfg.smtp_port || envCfg.smtp_port || 587);
      return {
        enabled: dbCfg.enabled !== undefined ? Boolean(dbCfg.enabled) : true,
        smtp_host: String(dbCfg.smtp_host || envCfg.smtp_host || 'smtp.gmail.com').trim(),
        smtp_port: port,
        smtp_secure: dbCfg.smtp_secure !== undefined ? Boolean(dbCfg.smtp_secure) : (port === 465),
        smtp_user: String(dbCfg.smtp_user || '').trim(),
        smtp_pass: String(dbCfg.smtp_pass || '').trim(),
        smtp_from: String(dbCfg.smtp_from || '').trim(),
        source: 'database'
      };
    }

    return {
      ...envCfg,
      source: envCfg.smtp_user && envCfg.smtp_pass ? 'env' : 'none'
    };
  }

  isConfigured() {
    const cfg = this.getConfig();
    return Boolean(cfg.enabled && cfg.smtp_host && cfg.smtp_user && cfg.smtp_pass);
  }

  maskSecret(secret) {
    if (!secret) return '';
    if (secret.length <= 4) return '••••';
    return `${secret.slice(0, 2)}${'•'.repeat(Math.min(10, secret.length - 4))}${secret.slice(-2)}`;
  }

  getSafeConfig() {
    const cfg = this.getConfig();
    return {
      enabled: cfg.enabled,
      configured: this.isConfigured(),
      source: cfg.source,
      smtp_host: cfg.smtp_host,
      smtp_port: cfg.smtp_port,
      smtp_secure: cfg.smtp_secure,
      smtp_user: cfg.smtp_user,
      smtp_from: cfg.smtp_from || (cfg.smtp_user ? `PJBOOKING Patra Jasa <${cfg.smtp_user}>` : ''),
      has_pass: Boolean(cfg.smtp_pass),
      pass_masked: this.maskSecret(cfg.smtp_pass)
    };
  }

  async saveConfig(db, payload = {}) {
    const current = this.getConfig();
    const port = Number(payload.smtp_port || current.smtp_port || 587);
    const next = {
      enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : current.enabled,
      smtp_host: String(payload.smtp_host ?? current.smtp_host ?? 'smtp.gmail.com').trim(),
      smtp_port: Number.isNaN(port) ? 587 : port,
      smtp_secure: payload.smtp_secure !== undefined ? Boolean(payload.smtp_secure) : (port === 465),
      smtp_user: String(payload.smtp_user ?? current.smtp_user ?? '').trim(),
      smtp_pass: payload.smtp_pass && String(payload.smtp_pass).trim()
        ? String(payload.smtp_pass).trim()
        : (current.smtp_pass || ''),
      smtp_from: String(payload.smtp_from ?? current.smtp_from ?? '').trim()
    };

    if (db && db.settings && typeof db.settings.set === 'function') {
      await db.settings.set('smtp_config', next);
    }
    this.dbConfig = next;
    return this.getSafeConfig();
  }

  getTransporter() {
    if (!this.isConfigured()) return null;
    const cfg = this.getConfig();
    return nodemailer.createTransport({
      host: cfg.smtp_host,
      port: cfg.smtp_port,
      secure: cfg.smtp_secure || cfg.smtp_port === 465,
      auth: {
        user: cfg.smtp_user,
        pass: cfg.smtp_pass
      }
    });
  }

  buildEndingSoonContent(booking, minutesLeft = 15) {
    const roomName = booking.court_name || 'Ruang Meeting';
    const customerName = booking.customer_name || 'Pelanggan';
    const startStr = String(booking.start_time || '').slice(0, 5);
    const endStr = String(booking.end_time || '').slice(0, 5);
    const subject = `⏰ Pengingat ${minutesLeft} Menit: Penggunaan Ruang Meeting ${roomName} Akan Berakhir`;

    const text = [
      `Halo ${customerName},`,
      '',
      `Kami menginformasikan bahwa penggunaan ruang meeting Anda (${roomName}) akan berakhir dalam waktu ${minutesLeft} menit lagi.`,
      '',
      `Detail Pemesanan Ruang Meeting:`,
      `- No. Booking   : ${booking.id}`,
      `- Ruang Meeting : ${roomName}`,
      `- Tanggal       : ${booking.booking_date}`,
      `- Jam Sesi      : ${startStr} - ${endStr} WIB`,
      '',
      `Mohon bersiap untuk mengakhiri sesi tepat waktu atau melakukan perpanjangan reservasi melalui portal PJBOOKING. Akses QR Code & PIN pintu otomatis akan dinonaktifkan setelah waktu penggunaan berakhir.`,
      '',
      `Terima kasih atas kepercayaan Anda,`,
      `PJBOOKING — PT Patra Jasa`,
      `Jl. Medan Merdeka Timur No. 11–13, Gambir, Jakarta Pusat 10110`
    ].join('\n');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 14px; border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #0f2942 0%, #134e6f 100%); color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
          <div style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #7dd3fc; margin-bottom: 4px;">
            NOTIFIKASI PENGINGAT OTOMATIS
          </div>
          <h2 style="margin: 0; font-size: 19px;">⏰ Penggunaan Ruang Meeting Berakhir ${minutesLeft} Menit Lagi</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">PJBOOKING — PT Patra Jasa</p>
        </div>
        <div style="background: #ffffff; padding: 24px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none; color: #0f172a;">
          <p style="margin-top: 0; font-size: 15px;">Halo <strong>${customerName}</strong>,</p>
          <p style="line-height: 1.65; font-size: 14px; color: #334155;">
            Kami menginformasikan bahwa penggunaan <strong>${roomName}</strong> akan berakhir dalam waktu <strong style="color: #b45309;">${minutesLeft} menit lagi</strong>. Berikut detail reservasi Anda:
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; background: #f8fafc; border-radius: 8px; overflow: hidden;">
            <tr><td style="padding: 9px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">No. Booking</td><td style="padding: 9px 14px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">${booking.id}</td></tr>
            <tr><td style="padding: 9px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Ruang Meeting</td><td style="padding: 9px 14px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">${roomName}</td></tr>
            <tr><td style="padding: 9px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Tanggal</td><td style="padding: 9px 14px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">${booking.booking_date}</td></tr>
            <tr><td style="padding: 9px 14px; color: #64748b;">Jam Penggunaan</td><td style="padding: 9px 14px; font-weight: 700; color: #0e7490;">${startStr} - ${endStr} WIB</td></tr>
          </table>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 13px 15px; font-size: 13px; color: #92400e; line-height: 1.55;">
            Mohon bersiap untuk menyelesaikan sesi tepat waktu atau melakukan perpanjangan reservasi melalui portal <strong>PJBOOKING</strong>. Akses QR Code &amp; PIN pintu akan otomatis dinonaktifkan setelah jadwal berakhir.
          </div>
          <p style="margin: 20px 0 0; font-size: 12px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px;">
            Email ini dikirim otomatis oleh sistem PJBOOKING.<br/>
            Jl. Medan Merdeka Timur No. 11–13, RT.6/RW.1, Gambir, Kota Jakarta Pusat, DKI Jakarta 10110
          </p>
        </div>
      </div>
    `;

    return { subject, text, html, roomName, startStr, endStr };
  }

  async sendBookingEndingSoonEmail(booking, minutesLeft = 15) {
    const to = (booking.customer_email || '').trim();
    if (!to) {
      return { success: false, skipped: true, reason: 'NO_EMAIL' };
    }

    const { subject, text, html, roomName, startStr, endStr } = this.buildEndingSoonContent(booking, minutesLeft);

    const transporter = this.getTransporter();
    if (!transporter) {
      console.log(`\n======================================================`);
      console.log(`[EMAIL PENGINGAT 15 MENIT (LOG ONLY - SMTP belum diatur)]`);
      console.log(`To     : ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Booking: ${booking.id} (${roomName} | ${startStr}-${endStr} WIB)`);
      console.log(`======================================================\n`);
      return { success: true, mode: 'LOG_ONLY', to, subject };
    }

    const cfg = this.getConfig();
    const from = (cfg.smtp_from || `PJBOOKING Patra Jasa <${cfg.smtp_user}>`).trim();
    const info = await transporter.sendMail({ from, to, subject, text, html });
    console.log(`[Email Pengingat 15m SENT] ✅ To: ${to} | Booking: ${booking.id} | MessageId: ${info.messageId}`);
    return { success: true, mode: 'SMTP_LIVE', to, subject, messageId: info.messageId };
  }

  async sendTestEmail(toEmail) {
    const to = String(toEmail || '').trim();
    if (!to || !to.includes('@')) {
      return { success: false, message: 'Masukkan alamat email tujuan yang valid.' };
    }

    if (!this.isConfigured()) {
      return {
        success: false,
        message: 'Konfigurasi SMTP belum lengkap atau nonaktif. Isi SMTP Host, Email Pengirim, dan App Password terlebih dahulu.'
      };
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const endDt = new Date(now.getTime() + 15 * 60000);
    const startDt = new Date(endDt.getTime() - 60 * 60000);

    const sampleBooking = {
      id: 'TEST-15MIN-REMINDER',
      customer_name: 'Pelanggan Uji Coba',
      customer_email: to,
      court_name: 'Executive Meeting Room (Uji Coba)',
      booking_date: today,
      start_time: `${pad(startDt.getHours())}:${pad(startDt.getMinutes())}:00`,
      end_time: `${pad(endDt.getHours())}:${pad(endDt.getMinutes())}:00`
    };

    const result = await this.sendBookingEndingSoonEmail(sampleBooking, 15);
    return {
      success: true,
      message: `Email pengingat 15 menit berhasil dikirim ke ${to}.`,
      data: result
    };
  }
}

module.exports = new EmailService();
