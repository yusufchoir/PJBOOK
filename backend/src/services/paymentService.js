const db = require('../db');
const ticketService = require('./ticketService');
const notificationService = require('./notificationService');
const { SETTINGS } = require('../config/constants');

class PaymentService {
  /**
   * Bangkitkan Referensi Pembayaran Otomatis yang unik
   */
  generateAutoPaymentRef() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `AUTO-${Date.now().toString().slice(-8)}-${rand}`;
  }

  /**
   * Inisialisasi Pembayaran Otomatis untuk Booking baru
   */
  async createAutoPayment(booking) {
    const paymentRef = this.generateAutoPaymentRef();
    const expiredAt = new Date(Date.now() + SETTINGS.VA_EXPIRY_MINUTES * 60000).toISOString();

    const payment = await db.payments.create({
      id: `PAY-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`,
      booking_id: booking.id,
      payment_method: 'AUTO_PAYMENT',
      va_bank: 'AUTO',
      va_number: paymentRef,
      amount: booking.total_price,
      expired_at: expiredAt,
      status: 'UNPAID'
    });

    return payment;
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
