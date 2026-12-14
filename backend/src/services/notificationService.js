/**
 * Telegram Notification Service
 * Mengirimkan notifikasi detail e-tiket & akses pintu IoT ke Telegram via Bot API
 * dengan fallback log lokal apabila TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID belum disetel.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

class NotificationService {
  isConfigured() {
    const botToken = process.env.TELEGRAM_BOT_TOKEN ? process.env.TELEGRAM_BOT_TOKEN.trim() : '';
    const chatId = process.env.TELEGRAM_CHAT_ID ? process.env.TELEGRAM_CHAT_ID.trim() : '';
    return Boolean(botToken && chatId);
  }

  resolveChatIds(customerTelegram) {
    const rawTargets = [];
    if (customerTelegram) {
      rawTargets.push(String(customerTelegram).trim());
    }
    if (process.env.TELEGRAM_CHAT_ID) {
      for (const part of String(process.env.TELEGRAM_CHAT_ID).split(',')) {
        const trimmed = part.trim();
        if (trimmed) rawTargets.push(trimmed);
      }
    }

    const uniqueNumeric = [];
    for (const target of rawTargets) {
      if (/^-?\d+$/.test(target) && !uniqueNumeric.includes(target)) {
        uniqueNumeric.push(target);
      }
    }
    return uniqueNumeric;
  }

  async sendTicketTelegram({
    customerPhone,
    customerTelegram,
    customerName,
    bookingId,
    courtName,
    bookingDate,
    startTime,
    endTime,
    pinCode,
    qrToken,
    totalPrice
  }) {
    const priceLine = totalPrice !== undefined && totalPrice !== null
      ? `\n• Total Bayar  : <b>Rp ${escapeHtml(Number(totalPrice).toLocaleString('id-ID'))}</b> (LUNAS)`
      : '';

    const pinLine = pinCode && pinCode !== 'QRONLY'
      ? `\n• PIN 6 Digit   : <code>${escapeHtml(pinCode)}</code>`
      : '';

    const htmlMessage = [
      `🎉 <b>Pembayaran Otomatis Berhasil!</b>`,
      `Halo <b>${escapeHtml(customerName)}</b>, pemesanan lapangan di <b>PatraBooking</b> telah dikonfirmasi.`,
      ``,
      `<b>Detail Pemesanan:</b>`,
      `• No. Booking  : <code>${escapeHtml(bookingId)}</code>`,
      `• Lapangan     : <b>${escapeHtml(courtName)}</b>`,
      `• Tanggal      : <b>${escapeHtml(bookingDate)}</b>`,
      `• Jam Sesi     : <b>${escapeHtml(startTime)} - ${escapeHtml(endTime)} WIB</b>${priceLine}`,
      customerPhone ? `• Kontak       : ${escapeHtml(customerPhone)}` : null,
      ``,
      `🔑 <b>AKSES PINTU IOT HIKVISION:</b>`,
      `• Token QR Code : <code>${escapeHtml(qrToken)}</code>${pinLine}`,
      ``,
      `ℹ️ Pintu otomatis dapat dibuka mulai <b>15 menit sebelum</b> sesi dimulai hingga <b>10 menit setelah</b> sesi selesai.`,
      `Selamat berolahraga! 🏸⚽🎾`
    ].filter((line) => line !== null).join('\n');

    const botToken = process.env.TELEGRAM_BOT_TOKEN ? process.env.TELEGRAM_BOT_TOKEN.trim() : '';
    const chatIds = this.resolveChatIds(customerTelegram);
    const timestamp = new Date().toISOString();

    if (!botToken || chatIds.length === 0) {
      console.log(`\n======================================================`);
      console.log(`[TELEGRAM NOTIFICATION (LOG ONLY)]`);
      console.log(`Target: ${customerTelegram || customerPhone || 'not_configured'}`);
      console.log(`Message:\n${htmlMessage.replace(/<[^>]+>/g, '')}`);
      console.log(`======================================================\n`);

      return {
        success: true,
        channel: 'TELEGRAM',
        mode: 'LOG_ONLY',
        sent_to: customerTelegram || customerPhone || 'not_configured',
        status: 'LOGGED',
        message: 'TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum disetel.',
        timestamp
      };
    }

    const apiBase = (process.env.TELEGRAM_API_BASE_URL || 'https://api.telegram.org').replace(/\/$/, '');
    const endpoint = `${apiBase}/bot${botToken}/sendMessage`;

    const deliveredTo = [];
    const errors = [];

    for (const chatId of chatIds) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: htmlMessage,
            parse_mode: 'HTML'
          }),
          signal: AbortSignal.timeout(5000)
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => `HTTP ${res.status}`);
          errors.push({ chat_id: chatId, error: errText });
        } else {
          const json = await res.json().catch(() => ({ ok: true }));
          if (json && json.ok === false) {
            errors.push({ chat_id: chatId, error: json.description || 'Telegram API returned ok: false' });
          } else {
            deliveredTo.push(chatId);
          }
        }
      } catch (err) {
        errors.push({ chat_id: chatId, error: err.message });
      }
    }

    const allFailed = deliveredTo.length === 0;
    if (errors.length > 0) {
      console.warn('[TELEGRAM NOTIFICATION ERROR]', errors);
    }

    return {
      success: !allFailed,
      channel: 'TELEGRAM',
      mode: 'LIVE',
      sent_to: deliveredTo.length > 0 ? deliveredTo.join(', ') : chatIds.join(', '),
      status: allFailed ? 'FAILED' : 'DELIVERED',
      timestamp,
      ...(errors.length > 0 ? { errors } : {})
    };
  }
}

module.exports = new NotificationService();
