const QRCode = require('qrcode');
const db = require('../db');
const ticketService = require('./ticketService');
const notificationService = require('./notificationService');
const duitkuService = require('./duitkuService');
const xenditService = require('./xenditService');
const { SETTINGS } = require('../config/constants');

const DUMMY_QRIS_STATIC =
  '00020101021126580014ID.CO.QRIS.WWW0215ID10202600000010303UME5204739453033605802ID5914PJBOOKING DEMO6007JAKARTA61051011063040000';

class PaymentService {
  constructor() {
    this._providerPreference = null;
  }

  async loadProviderFromDb(dbRef) {
    try {
      if (dbRef?.settings?.get) {
        const saved = await dbRef.settings.get('payment_gateway_active');
        if (typeof saved === 'string' && saved.trim()) {
          this._providerPreference = saved.trim().toUpperCase();
        }
      }
    } catch (err) {
      console.warn('[Payment] Gagal memuat preferensi provider:', err.message);
    }
    return this.getActiveProvider();
  }

  async setActiveProvider(dbRef, provider) {
    const normalized = String(provider || 'AUTO').trim().toUpperCase();
    const valid = ['AUTO', 'DUITKU', 'XENDIT', 'SIMULATION'].includes(normalized) ? normalized : 'AUTO';
    if (dbRef?.settings?.set) {
      await dbRef.settings.set('payment_gateway_active', valid);
    }
    this._providerPreference = valid;
    return valid;
  }

  getProviderPreference() {
    const raw = this._providerPreference || process.env.PAYMENT_PROVIDER || 'AUTO';
    const normalized = String(raw).trim().toUpperCase();
    return ['AUTO', 'DUITKU', 'XENDIT', 'SIMULATION'].includes(normalized) ? normalized : 'AUTO';
  }

  getActiveProvider() {
    const pref = this.getProviderPreference();
    if (pref === 'SIMULATION') return 'SIMULATION';
    if (pref === 'XENDIT') return xenditService.isConfigured() ? 'XENDIT' : 'SIMULATION';
    if (pref === 'DUITKU') return duitkuService.isConfigured() ? 'DUITKU' : 'SIMULATION';
    // AUTO: pilih yang sudah terkonfigurasi
    if (duitkuService.isConfigured()) return 'DUITKU';
    if (xenditService.isConfigured()) return 'XENDIT';
    return 'SIMULATION';
  }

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
    let gatewayEnv = null;
    let gatewayReference = null;
    let paymentUrl = null;
    let qrisPayload = null;

    const chosenProvider = this.getActiveProvider();

    if (chosenProvider === 'XENDIT' && xenditService.isConfigured()) {
      try {
        const xenditRes = await xenditService.createInvoice(booking, SETTINGS.VA_EXPIRY_MINUTES);
        paymentProvider = 'XENDIT';
        gatewayEnv = xenditRes.env;
        gatewayReference = xenditRes.invoiceId;
        paymentUrl = xenditRes.invoiceUrl || null;
        if (xenditRes.invoiceId) {
          paymentRef = xenditRes.invoiceId;
        }
        if (xenditRes.invoiceUrl) {
          qrisPayload = xenditRes.invoiceUrl;
        }
        console.log(`[XENDIT ${xenditRes.env.toUpperCase()}] Invoice dibuat: order=${booking.id} id=${xenditRes.invoiceId}`);
      } catch (err) {
        console.error('[XENDIT Invoice Error]', err.message);
        if (process.env.XENDIT_STRICT === 'true') {
          throw err;
        }
      }
    } else if (chosenProvider === 'DUITKU' && duitkuService.isConfigured()) {
      try {
        const duitkuRes = await duitkuService.createTransaction(booking, SETTINGS.VA_EXPIRY_MINUTES);
        paymentProvider = 'DUITKU';
        gatewayEnv = duitkuRes.env;
        gatewayReference = duitkuRes.reference;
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

    const vaBank = paymentProvider === 'XENDIT'
      ? 'XENDIT_INVOICE'
      : (paymentProvider === 'DUITKU' ? 'DUITKU_QRIS' : 'QRIS');

    const payment = await db.payments.create({
      id: `PAY-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`,
      booking_id: booking.id,
      payment_method: paymentProvider === 'XENDIT' ? 'XENDIT' : 'QRIS',
      va_bank: vaBank,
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
      duitku_env: paymentProvider === 'DUITKU' ? gatewayEnv : null,
      duitku_reference: paymentProvider === 'DUITKU' ? gatewayReference : null,
      xendit_env: paymentProvider === 'XENDIT' ? gatewayEnv : null,
      xendit_invoice_id: paymentProvider === 'XENDIT' ? gatewayReference : null,
      payment_url: paymentUrl,
      qris_qr_url: qrisQrUrl,
      qris_payload: qrisPayload,
      is_dynamic_qris: paymentProvider !== 'XENDIT' && Boolean(qrisQrUrl)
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
