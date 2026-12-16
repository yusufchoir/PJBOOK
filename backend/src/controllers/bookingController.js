const db = require('../db');
const paymentService = require('../services/paymentService');
const ticketService = require('../services/ticketService');
const notificationService = require('../services/notificationService');
const hikvisionService = require('../services/hikvisionService');
const { ROLES } = require('../config/constants');

function isBookingOwner(booking, user) {
  if (!booking || !user) return false;
  if (booking.created_by_user_id != null && Number(booking.created_by_user_id) === Number(user.id)) {
    return true;
  }
  if (booking.customer_email && user.email) {
    return booking.customer_email.toLowerCase() === user.email.toLowerCase();
  }
  return false;
}

/**
 * Helper: Tambahkan durasi jam ke waktu HH:mm
 */
function addHoursToTime(timeStr, hours) {
  const [h, m] = timeStr.split(':').map(Number);
  const totalMinutes = h * 60 + m + Math.round(hours * 60);
  const endH = Math.floor(totalMinutes / 60) % 24;
  const endM = totalMinutes % 60;
  return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}:00`;
}

class BookingController {
  constructor() {
    this.create = this.create.bind(this);
    this.walkIn = this.walkIn.bind(this);
    this.getAll = this.getAll.bind(this);
    this.getById = this.getById.bind(this);
    this.delete = this.delete.bind(this);
  }

  /**
   * 1. Pemesanan Online oleh Pelanggan (Pembayaran Otomatis + Notifikasi Telegram)
   */
  async create(req, res, next) {
    try {
      const {
        customer_name,
        customer_phone,
        customer_email,
        telegram_chat_id,
        court_id,
        booking_date,
        start_time,
        duration_hours = 1,
        auto_pay = true
      } = req.body;

      if (!customer_name || !customer_phone || !court_id || !booking_date || !start_time) {
        return res.status(400).json({
          success: false,
          message: 'Nama pelanggan, nomor telepon/Telegram, lapangan, tanggal, dan jam booking wajib diisi.'
        });
      }

      const duration = Number(duration_hours);
      if (duration < 1 || (duration > 8 && duration !== 24)) {
        return res.status(400).json({ success: false, message: 'Durasi booking yang tersedia adalah 1 s/d 8 jam atau 1 hari (24 jam).' });
      }

      const court = await db.courts.findById(court_id);
      if (!court || court.status !== 'ACTIVE') {
        return res.status(404).json({ success: false, message: 'Lapangan tidak tersedia atau sedang pemeliharaan.' });
      }

      const cleanStartTime = start_time.length === 5 ? `${start_time}:00` : start_time;
      const cleanEndTime = addHoursToTime(cleanStartTime, duration);

      // Cek bentrok jadwal
      const conflict = await db.bookings.checkConflict(court_id, booking_date, cleanStartTime, cleanEndTime);
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Jadwal bentrok! Lapangan telah dibooking pada jam ${conflict.start_time.slice(0,5)} - ${conflict.end_time.slice(0,5)}.`
        });
      }

      const totalPrice = duration * Number(court.hourly_rate);

      // Buat record booking
      const booking = await db.bookings.create({
        customer_name,
        customer_phone,
        customer_email: customer_email || (req.user ? req.user.email : ''),
        court_id,
        court_name: court.name,
        booking_date,
        start_time: cleanStartTime,
        end_time: cleanEndTime,
        duration_hours: duration,
        booking_source: 'ONLINE',
        total_price: totalPrice,
        status: 'PENDING',
        created_by_user_id: req.user ? req.user.id : null
      });

      // Buat tagihan Pembayaran Otomatis
      const payment = await paymentService.createAutoPayment(booking);

      if (auto_pay !== false) {
        const paidResult = await paymentService.processPaymentSuccess(
          payment.id,
          `AUTO-PAY-${Date.now()}`,
          { telegramChatId: telegram_chat_id }
        );

        return res.status(201).json({
          success: true,
          message: 'Pemesanan & pembayaran otomatis berhasil! E-Tiket diterbitkan dan notifikasi dikirim via Telegram.',
          data: {
            booking: paidResult.booking,
            payment: paidResult.payment,
            ticket: paidResult.ticket,
            notification: paidResult.notification
          }
        });
      }

      res.status(201).json({
        success: true,
        message: 'Pemesanan berhasil dibuat. Menunggu konfirmasi pembayaran otomatis.',
        data: {
          booking,
          payment: {
            id: payment.id,
            payment_method: payment.payment_method,
            va_bank: payment.va_bank,
            va_number: payment.va_number,
            payment_provider: payment.payment_provider || 'SIMULATION',
            duitku_env: payment.duitku_env || null,
            duitku_reference: payment.duitku_reference || null,
            xendit_env: payment.xendit_env || null,
            xendit_invoice_id: payment.xendit_invoice_id || null,
            payment_url: payment.payment_url || null,
            qris_qr_url: payment.qris_qr_url,
            is_dynamic_qris: Boolean(payment.is_dynamic_qris),
            amount: payment.amount,
            expired_at: payment.expired_at,
            status: payment.status
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 2. Pemesanan Walk-in Langsung di Lokasi (Role ADMIN & SUPER_ADMIN)
   */
  async walkIn(req, res, next) {
    try {
      const {
        customer_name,
        customer_phone,
        customer_email,
        telegram_chat_id,
        court_id,
        booking_date,
        start_time,
        duration_hours = 1,
        payment_method = 'CASH',
        auto_confirm = true
      } = req.body;

      if (!customer_name || !court_id || !booking_date || !start_time) {
        return res.status(400).json({ success: false, message: 'Nama pelanggan, lapangan, tanggal, dan jam wajib diisi.' });
      }

      const court = await db.courts.findById(court_id);
      if (!court) {
        return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan.' });
      }

      const duration = Number(duration_hours);
      const cleanStartTime = start_time.length === 5 ? `${start_time}:00` : start_time;
      const cleanEndTime = addHoursToTime(cleanStartTime, duration);

      const conflict = await db.bookings.checkConflict(court_id, booking_date, cleanStartTime, cleanEndTime);
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Jadwal bentrok pada jam ${conflict.start_time.slice(0,5)} - ${conflict.end_time.slice(0,5)}.`
        });
      }

      const totalPrice = duration * Number(court.hourly_rate);

      // Simpan booking Walk-in
      const booking = await db.bookings.create({
        customer_name,
        customer_phone: customer_phone || '+62800000000',
        customer_email: customer_email ? String(customer_email).trim() : '',
        court_id,
        court_name: court.name,
        booking_date,
        start_time: cleanStartTime,
        end_time: cleanEndTime,
        duration_hours: duration,
        booking_source: 'WALK_IN',
        total_price: totalPrice,
        status: auto_confirm ? 'CONFIRMED' : 'PENDING',
        created_by_user_id: req.user ? req.user.id : null
      });

      // Catat payment (Lunas di tempat jika auto_confirm)
      const payment = await db.payments.create({
        booking_id: booking.id,
        payment_method: payment_method || 'CASH',
        va_bank: 'KASIR_ONSITE',
        va_number: `POS-${booking.id.slice(-6)}`,
        amount: totalPrice,
        expired_at: new Date(Date.now() + 86400000).toISOString(),
        paid_at: auto_confirm ? new Date().toISOString() : null,
        status: auto_confirm ? 'PAID' : 'UNPAID',
        gateway_transaction_id: `POS-RECEIPT-${Date.now().toString().slice(-6)}`
      });

      let ticket = null;
      let notification = null;
      if (auto_confirm) {
        ticket = await ticketService.createTicketForBooking(booking);
        notification = await notificationService.sendTicketTelegram({
          customerPhone: booking.customer_phone,
          customerTelegram: telegram_chat_id || '',
          customerName: booking.customer_name,
          bookingId: booking.id,
          courtName: court ? court.name : 'Lapangan Patra',
          bookingDate: booking.booking_date,
          startTime: booking.start_time,
          endTime: booking.end_time,
          pinCode: ticket.pin_code,
          qrToken: ticket.qr_token,
          totalPrice: booking.total_price
        });
      }

      res.status(201).json({
        success: true,
        message: 'Pemesanan walk-in on-site berhasil diproses.',
        data: {
          booking,
          payment,
          ticket,
          notification
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 3. Ambil Daftar Booking (Admin/Super Admin: semua; Customer: milik sendiri)
   */
  async getAll(req, res, next) {
    try {
      const { date, court_id, status } = req.query;
      let bookings = await db.bookings.findAll({ date, court_id, status });
      if (req.user && req.user.role === ROLES.CUSTOMER) {
        bookings = bookings.filter((b) => isBookingOwner(b, req.user));
      }
      res.json({ success: true, count: bookings.length, data: bookings });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 4. Ambil Detail Booking & E-Tiket Lengkap
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const booking = await db.bookings.findById(id);

      if (!booking) {
        return res.status(404).json({ success: false, message: 'Data pemesanan tidak ditemukan.' });
      }

      if (req.user && req.user.role === ROLES.CUSTOMER && !isBookingOwner(booking, req.user)) {
        return res.status(403).json({
          success: false,
          message: 'Akses ditolak. Anda hanya dapat melihat booking milik Anda sendiri.'
        });
      }

      // Jika tiket ada, tambahkan QR Data URL base64 image untuk kemudahan tampilan di frontend
      let ticketData = null;
      if (booking.ticket) {
        const qrDataUrl = await ticketService.generateQrDataUrl(booking.ticket.qr_token);
        ticketData = {
          ...booking.ticket,
          qrDataUrl
        };
      }

      res.json({
        success: true,
        data: {
          ...booking,
          ticket: ticketData
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 5. Hapus Data Jadwal Booking (Admin & Super Admin)
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const booking = await db.bookings.findById(id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Data jadwal booking tidak ditemukan.' });
      }

      if (booking.ticket) {
        try {
          const device = await db.iotDevices.findByCourtId(booking.court_id);
          if (device) {
            const empNo = hikvisionService.generateEmployeeNo(booking.ticket.id, booking.id, booking.ticket.pin_code);
            await hikvisionService.revokeTicketFromTerminal(device, empNo);
          }
        } catch (err) {
          console.warn('[Hikvision Revoke Notice]', err.message);
        }
      }

      const deleted = await db.bookings.delete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Gagal menghapus data jadwal booking.' });
      }

      res.json({ success: true, message: `Jadwal booking ${id} berhasil dihapus.` });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new BookingController();
