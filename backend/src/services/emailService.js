const nodemailer = require('nodemailer');

/**
 * =============================================================================
 * EMAIL NOTIFICATION & 15-MINUTE ALARM SERVICE (SMTP / Nodemailer)
 * =============================================================================
 * Mengirim email pengingat/alarm otomatis ke email pelanggan yang terdaftar
 * ketika sisa waktu sesi booking tinggal <= 15 menit.
 *
 * Konfigurasi via .env:
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_SECURE=false
 *   SMTP_USER=emailanda@gmail.com
 *   SMTP_PASS=app_password_gmail_16_digit
 *   SMTP_FROM="PJBOOKING Alarm <emailanda@gmail.com>"
 */
class EmailService {
  isConfigured() {
    return Boolean(
      (process.env.SMTP_HOST || '').trim() &&
      (process.env.SMTP_USER || '').trim() &&
      (process.env.SMTP_PASS || '').trim()
    );
  }

  getTransporter() {
    if (!this.isConfigured()) return null;
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: process.env.SMTP_PASS.trim()
      }
    });
  }

  async sendBookingEndingSoonEmail(booking, minutesLeft = 15) {
    const to = (booking.customer_email || '').trim();
    if (!to) {
      return { success: false, skipped: true, reason: 'NO_EMAIL' };
    }

    const courtName = booking.court_name || 'Meeting Room';
    const startStr = String(booking.start_time || '').slice(0, 5);
    const endStr = String(booking.end_time || '').slice(0, 5);
    const subject = `⏰ Alarm Sisa Waktu ${minutesLeft} Menit — ${courtName} (${booking.id})`;

    const text = [
      `Halo ${booking.customer_name || 'Pelanggan'},`,
      '',
      `Ini adalah pengingat otomatis bahwa waktu booking Anda tersisa sekitar ${minutesLeft} menit lagi.`,
      '',
      `Detail Reservasi:`,
      `- No. Booking : ${booking.id}`,
      `- Ruangan     : ${courtName}`,
      `- Tanggal     : ${booking.booking_date}`,
      `- Jam Sesi    : ${startStr} - ${endStr} WIB`,
      '',
      `Mohon bersiap untuk mengakhiri sesi tepat waktu atau melakukan perpanjangan booking melalui portal PJBOOKING. Akses QR Code & PIN pintu akan otomatis dinonaktifkan setelah masa booking berakhir.`,
      '',
      `Terima kasih,`,
      `PJBOOKING System`
    ].join('\n');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 14px; border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #0f2942 0%, #134e6f 100%); color: #ffffff; padding: 18px 22px; border-radius: 10px 10px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">⏰ Alarm Sisa Waktu Booking (${minutesLeft} Menit)</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">PJBOOKING — Sistem Reservasi Meeting Room</p>
        </div>
        <div style="background: #ffffff; padding: 22px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none; color: #0f172a;">
          <p style="margin-top: 0;">Halo <strong>${booking.customer_name || 'Pelanggan'}</strong>,</p>
          <p style="line-height: 1.6;">Waktu reservasi Anda akan berakhir dalam <strong>${minutesLeft} menit lagi</strong>. Berikut rincian sesi Anda:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px;">
            <tr><td style="padding: 6px 0; color: #64748b;">No. Booking</td><td style="padding: 6px 0; font-weight: 700;">${booking.id}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Ruangan</td><td style="padding: 6px 0; font-weight: 700;">${courtName}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Tanggal</td><td style="padding: 6px 0; font-weight: 700;">${booking.booking_date}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Jam Sesi</td><td style="padding: 6px 0; font-weight: 700; color: #0e7490;">${startStr} - ${endStr} WIB</td></tr>
          </table>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px; font-size: 13px; color: #92400e;">
            Mohon bersiap untuk menyelesaikan sesi tepat waktu atau melakukan booking tambahan. Akses QR Code &amp; PIN pintu akan otomatis dicabut setelah sesi selesai.
          </div>
          <p style="margin: 18px 0 0; font-size: 12px; color: #64748b;">Email ini dikirim otomatis oleh sistem PJBOOKING.</p>
        </div>
      </div>
    `;

    const transporter = this.getTransporter();
    if (!transporter) {
      console.log(`\n======================================================`);
      console.log(`[EMAIL ALARM 15 MENIT (LOG ONLY - SMTP belum diatur di .env)]`);
      console.log(`To     : ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Booking: ${booking.id} (${courtName} | ${startStr}-${endStr} WIB)`);
      console.log(`======================================================\n`);
      return { success: true, mode: 'LOG_ONLY', to, subject };
    }

    const from = (process.env.SMTP_FROM || `PJBOOKING Alarm <${process.env.SMTP_USER.trim()}>`).trim();
    const info = await transporter.sendMail({ from, to, subject, text, html });
    console.log(`[Email Alarm 15m SENT] ✅ To: ${to} | Booking: ${booking.id} | MessageId: ${info.messageId}`);
    return { success: true, mode: 'SMTP_LIVE', to, subject, messageId: info.messageId };
  }
}

module.exports = new EmailService();
