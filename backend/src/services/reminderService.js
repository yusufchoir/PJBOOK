const emailService = require('./emailService');

/**
 * =============================================================================
 * 15-MINUTE BOOKING REMINDER / ALARM SERVICE
 * =============================================================================
 * Mengecek setiap 60 detik seluruh booking CONFIRMED yang belum dikirimi alarm.
 * Jika sisa waktu menuju jam selesai (end_time) berada di rentang 1 s/d 15 menit,
 * otomatis mengirim email alarm ke alamat email pelanggan yang terdaftar.
 */
class ReminderService {
  computeEndDateTime(bookingDate, startTime, endTime) {
    const dParts = String(bookingDate || '').slice(0, 10).split('-').map(Number);
    const sParts = String(startTime || '00:00:00').split(':').map(Number);
    const eParts = String(endTime || '00:00:00').split(':').map(Number);
    if (dParts.length !== 3 || dParts.some(Number.isNaN)) return null;

    const startDt = new Date(dParts[0], dParts[1] - 1, dParts[2], sParts[0] || 0, sParts[1] || 0, 0);
    const endDt = new Date(dParts[0], dParts[1] - 1, dParts[2], eParts[0] || 0, eParts[1] || 0, 0);
    if (endDt <= startDt) {
      endDt.setDate(endDt.getDate() + 1);
    }
    return endDt;
  }

  async checkAndSend15MinAlarms(db) {
    try {
      const bookings = await db.bookings.findPending15MinReminders();
      const now = Date.now();
      let sentCount = 0;

      for (const b of bookings) {
        if (!b.customer_email || !String(b.customer_email).includes('@')) continue;

        const endDt = this.computeEndDateTime(b.booking_date, b.start_time, b.end_time);
        if (!endDt) continue;

        const msLeft = endDt.getTime() - now;
        const minutesLeft = msLeft / 60000;

        // Kirim alarm jika sisa waktu > 0 dan <= 15 menit
        if (minutesLeft > 0 && minutesLeft <= 15) {
          try {
            const res = await emailService.sendBookingEndingSoonEmail(b, Math.max(1, Math.ceil(minutesLeft)));
            if (res && res.success) {
              await db.bookings.mark15MinReminderSent(b.id);
              sentCount += 1;
            }
          } catch (mailErr) {
            console.error(`[Email Alarm 15m Error] Booking ${b.id}:`, mailErr.message);
          }
        }
      }

      return { checked: bookings.length, sent: sentCount };
    } catch (err) {
      console.warn('[ReminderService Notice]', err.message);
      return { checked: 0, sent: 0 };
    }
  }
}

module.exports = new ReminderService();
