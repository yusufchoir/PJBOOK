const QRCode = require('qrcode');
const db = require('../db');
const ticketService = require('./ticketService');
const notificationService = require('./notificationService');
const duitkuService = require('./duitkuService');
const { SETTINGS } = require('../config/constants');

const DUMMY_QRIS_STATIC =
  '00020101021126580014ID.CO.QRIS.WWW0215ID10202600000010303UME5204739453033605802ID5914PJBOOKING DEMO6007JAKARTA61051011063040000';

class PaymentService {
  computeCRC16(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
        } else {
          crc = (crc << 1) & 0xFFFF;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  buildDynamicQrisPayload(staticQris, amount) {
    const src = (staticQris && staticQris.startsWith('000201')) ? staticQris : DUMMY_QRIS_STATIC;
    const crcIdx = src.lastIndexOf('6304');
    let base = crcIdx !== -1 ? src.slice(0, crcIdx) : src;
    base = base.replace('010211', '010212');

    const cleanAmount = String(Math.round(Number(amount) || 0));
    const tag54 = `54${String(cleanAmount.length).padStart(2, '0')}${cleanAmount}`;
    const tag58Idx = base.indexOf('5802ID');
    const dynamicBody = tag58Idx !== -1
      ? `${base.slice(0, tag58Idx)}${tag54}${base.slice(tag58Idx)}`
      : `${base}${tag54}`;

    const payloadForCrc = `${dynamicBody}6304`;
    const crc = this.computeCRC16(payloadForCrc);
    return `${payloadForCrc}${crc}`;
  }

  /**
   * Bangkitkan Referensi Pembayaran QRIS yang unik
   */
  generateAutoPaymentRef() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `QRIS-${Date.now().toString().slice(-8)}-${rand}`;
  }

  /**
   * Inisialisasi Pembayaran QRIS Dinamis untuk Booking baru
   * Jika DUITKU_MERCHANT_CODE & DUITKU_API_KEY diisi di .env, otomatis terhubung ke Duitku API V2.
   * Jika kosong, berjalan dalam mode QRIS Dummy / Simulasi.
   */
  async createAutoPayment(booking) {
    let paymentRef = this.generateAutoPaymentRef();
    const expiredAt = new Date(Date.now() + SETTINGS.VA_EXPIRY_MINUTES * 60000).toISOString();

    let paymentProvider = 'SIMULATION';
    let duitkuEnv = null;
    let duitkuReference = null;
    let paymentUrl = null;
    let qrisPayload = null;

    if (duitkuService.isConfigured()) {
      try {
        const duitkuRes = await duitkuService.createTransaction(booking, SETTINGS.VA_EXPIRY_MINUTES);
        paymentProvider = 'DUITKU';
        duitkuEnv = duitkuRes.env;
        duitkuReference = duitkuRes.reference;
        paymentUrl = duitkuRes.paymentUrl || null;
        if (duitkuRes.reference) {
          paymentRef = duitkuRes.reference;
        }
        if (duitkuRes.qrString) {
          qrisPayload = duitkuRes.qrString;
        }
        console.log(`[DUITKU ${duitkuRes.env.toUpperCase()}] Transaksi dibuat: order=${booking.id} ref=${duitkuRes.reference}`);
      } catch (err) {
        console.error('[DUITKU Inquiry Error]', err.message);
        if (process.env.DUITKU_STRICT === 'true') {
          throw err;
        }
      }
    }

    const payment = await db.payments.create({
      id: `PAY-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`,
      booking_id: booking.id,
      payment_method: 'QRIS',
      va_bank: paymentProvider === 'DUITKU' ? 'DUITKU_QRIS' : 'QRIS',
      va_number: paymentRef,
      amount: booking.total_price,
      expired_at: expiredAt,
      status: 'UNPAID'
    });

    if (!qrisPayload) {
      const staticQris = (process.env.QRIS_STATIC_STRING || '').trim();
      qrisPayload = this.buildDynamicQrisPayload(staticQris, booking.total_price);
    }

    let qrisQrUrl = null;
    try {
      qrisQrUrl = await QRCode.toDataURL(qrisPayload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 280,
        color: { dark: '#0f2942', light: '#ffffff' }
      });
    } catch (err) {
      console.error('[QRIS QR Generate Error]', err.message);
    }

    return {
      ...payment,
      payment_provider: paymentProvider,
      duitku_env: duitkuEnv,
      duitku_reference: duitkuReference,
      payment_url: paymentUrl,
      qris_qr_url: qrisQrUrl,
      qris_payload: qrisPayload,
      is_dynamic_qris: Boolean(qrisQrUrl)
    };
  }

  /**
   * Proses Pelunasan Pembayaran Otomatis / Webhook Gateway & Kirim Notifikasi Telegram
   */
  async processPaymentSuccess(paymentIdOrRef, transactionId = null, options = {}) {
    let payment = await db.payments.findById(paymentIdOrRef);
    if (!payment) {
      payment = await db.payments.findByVaNumber(paymentIdOrRef);
    }

    if (!payment) {
      throw new Error(`Data pembayaran tidak ditemukan untuk identifier: ${paymentIdOrRef}`);
    }

    if (payment.status === 'PAID') {
      const booking = await db.bookings.findById(payment.booking_id);
      const ticket = await ticketService.createTicketForBooking(booking);
      return { payment, booking, ticket, alreadyPaid: true };
    }

    // 1. Update status payment menjadi PAID
    const updatedPayment = await db.payments.updateStatus(
      payment.id,
      'PAID',
      transactionId || `AUTO-TRX-${Date.now()}`
    );

    // 2. Update status booking menjadi CONFIRMED
    const updatedBooking = await db.bookings.updateStatus(payment.booking_id, 'CONFIRMED');

    // 3. Generate tiket akses (QR + Hikvision sync)
    const ticket = await ticketService.createTicketForBooking(updatedBooking);

    // 4. Kirim notifikasi Telegram otomatis
    const court = await db.courts.findById(updatedBooking.court_id);
    const notification = await notificationService.sendTicketTelegram({
      customerPhone: updatedBooking.customer_phone,
      customerTelegram: options.telegramChatId || '',
      customerName: updatedBooking.customer_name,
      bookingId: updatedBooking.id,
      courtName: court ? court.name : 'Lapangan Patra',
      bookingDate: updatedBooking.booking_date,
      startTime: updatedBooking.start_time,
      endTime: updatedBooking.end_time,
      pinCode: ticket.pin_code,
      qrToken: ticket.qr_token,
      totalPrice: updatedBooking.total_price
    });

    return {
      payment: updatedPayment,
      booking: updatedBooking,
      ticket,
      notification
    };
  }
}

module.exports = new PaymentService();
