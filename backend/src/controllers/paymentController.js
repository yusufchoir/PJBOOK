const paymentService = require('../services/paymentService');
const duitkuService = require('../services/duitkuService');
const xenditService = require('../services/xenditService');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { ROLES, isPaymentSimulationEnabled } = require('../config/constants');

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

async function getManualPaymentConfig() {
  const saved = await db.settings.get('manual_payment_config').catch(() => null);
  const cfg = saved && typeof saved === 'object' ? saved : {};
  return {
    bank_name: String(cfg.bank_name || '').trim(),
    account_number: String(cfg.account_number || '').trim(),
    account_holder: String(cfg.account_holder || '').trim(),
    whatsapp_confirm: String(cfg.whatsapp_confirm || '').trim(),
    email_confirm: String(cfg.email_confirm || '').trim(),
    instructions: String(cfg.instructions || '').trim(),
    qris_image_url: String(cfg.qris_image_url || '').trim()
  };
}

class PaymentController {
  /**
   * Webhook Otomatis dari Payment Gateway (Pembayaran Otomatis)
   */
  async webhook(req, res, next) {
    try {
      const { payment_ref, va_number, transaction_id, status } = req.body;
      const ref = payment_ref || va_number;

      console.log('[PAYMENT GATEWAY WEBHOOK RECEIVED]', { payment_ref: ref, transaction_id, status });

      if (!ref) {
        return res.status(400).json({ success: false, message: 'Referensi pembayaran (payment_ref / va_number) diperlukan.' });
      }

      if (status !== undefined && status !== null) {
        const normalized = String(status).trim().toUpperCase();
        if (!['PAID', 'SETTLEMENT', 'SUCCESS'].includes(normalized)) {
          return res.status(200).json({
            success: true,
            ignored: true,
            message: 'Status webhook bukan pelunasan, diabaikan.'
          });
        }
      }

      const result = await paymentService.processPaymentSuccess(ref, transaction_id);

      res.json({
        success: true,
        message: 'Webhook pembayaran otomatis berhasil diproses. Tiket IoT diterbitkan dan notifikasi dikirim via Telegram.',
        data: {
          booking_id: result.booking.id,
          ticket_id: result.ticket.id,
          pin_code: result.ticket.pin_code,
          qr_token: result.ticket.qr_token,
          notification: result.notification
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Endpoint Simulasi Bayar Instan (Untuk Demo & Pengujian)
   */
  async simulatePay(req, res, next) {
    try {
      if (!isPaymentSimulationEnabled()) {
        return res.status(403).json({
          success: false,
          message: 'Endpoint simulasi pembayaran dinonaktifkan pada environment ini.'
        });
      }

      const { payment_id } = req.params;
      let payment = await db.payments.findById(payment_id);
      if (!payment) {
        payment = await db.payments.findByVaNumber(payment_id);
      }

      if (!payment) {
        return res.status(404).json({ success: false, message: 'Data pembayaran tidak ditemukan.' });
      }

      if (req.user && req.user.role === ROLES.CUSTOMER) {
        const booking = await db.bookings.findById(payment.booking_id);
        if (!isBookingOwner(booking, req.user)) {
          return res.status(403).json({
            success: false,
            message: 'Akses ditolak. Anda hanya dapat menyimulasikan pembayaran booking milik Anda sendiri.'
          });
        }
      }

      const result = await paymentService.processPaymentSuccess(payment.id);

      res.json({
        success: true,
        message: 'Simulasi pelunasan Pembayaran Otomatis berhasil! Notifikasi dikirim via Telegram.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Approval Pembayaran Manual oleh Admin / Super Admin berdasarkan Booking ID
   */
  async approveByBooking(req, res, next) {
    try {
      const { booking_id } = req.params;
      const booking = await db.bookings.findById(booking_id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Data booking tidak ditemukan.' });
      }

      let payment = await db.payments.findByBookingId(booking_id);
      if (!payment) {
        payment = await paymentService.createAutoPayment(booking);
      }

      const result = await paymentService.processPaymentSuccess(
        payment.id,
        `APPROVE-ADMIN-${Date.now()}`
      );

      res.json({
        success: true,
        message: 'Pembayaran berhasil di-approve! Status berubah menjadi CONFIRMED dan Tiket QR & PIN otomatis aktif.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Callback Resmi dari Duitku.com (application/x-www-form-urlencoded atau JSON)
   * Validasi signature: MD5(merchantCode + amount + merchantOrderId + apiKey)
   */
  async duitkuCallback(req, res, next) {
    try {
      const {
        merchantCode,
        amount,
        merchantOrderId,
        productDetail,
        additionalParam,
        paymentCode,
        resultCode,
        merchantUserId,
        reference,
        signature
      } = req.body || {};

      console.log('[DUITKU CALLBACK RECEIVED]', {
        merchantCode,
        merchantOrderId,
        amount,
        paymentCode,
        resultCode,
        reference
      });

      const isValid = duitkuService.verifyCallbackSignature({
        merchantCode,
        amount,
        merchantOrderId,
        signature
      });

      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Signature callback Duitku tidak valid.'
        });
      }

      if (String(resultCode) !== '00') {
        return res.status(200).json({
          success: true,
          ignored: true,
          message: `Callback Duitku diterima dengan resultCode=${resultCode} (belum lunas).`
        });
      }

      let payment = await db.payments.findByBookingId(merchantOrderId);
      if (!payment && reference) {
        payment = await db.payments.findByVaNumber(reference);
      }
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: `Data pembayaran tidak ditemukan untuk order ${merchantOrderId}.`
        });
      }

      const result = await paymentService.processPaymentSuccess(
        payment.id,
        reference || `DUITKU-${Date.now()}`
      );

      return res.status(200).json({
        success: true,
        message: 'Callback Duitku berhasil diproses. Booking CONFIRMED dan Tiket QR & PIN aktif.',
        data: {
          booking_id: result.booking.id,
          ticket_id: result.ticket?.id || null,
          reference: reference || null,
          productDetail,
          additionalParam,
          merchantUserId
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Status Payment Gateway Aktif untuk Halaman Checkout Pelanggan (Aman — tanpa API Key / Secret)
   */
  async getGatewayStatus(_req, res, next) {
    try {
      await duitkuService.loadFromDb(db);
      await xenditService.loadFromDb(db);
      await paymentService.loadProviderFromDb(db);
      const manual = await getManualPaymentConfig();
      res.json({
        success: true,
        data: {
          active_provider: paymentService.getActiveProvider(),
          provider_preference: paymentService.getProviderPreference(),
          duitku: duitkuService.getPublicStatus(),
          xendit: xenditService.getPublicStatus(),
          manual
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Status Konfigurasi Duitku (Aman — tanpa API Key)
   */
  async getDuitkuConfig(_req, res) {
    res.json({
      success: true,
      data: duitkuService.getPublicStatus()
    });
  }

  /**
   * Ambil Pengaturan Duitku untuk Super Admin (API Key dimasking)
   */
  async getDuitkuSettings(_req, res, next) {
    try {
      await duitkuService.loadFromDb(db);
      await paymentService.loadProviderFromDb(db);
      res.json({
        success: true,
        data: {
          ...duitkuService.getAdminSettings(),
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Simpan Pengaturan Duitku dari Dashboard Super Admin
   */
  async updateDuitkuSettings(req, res, next) {
    try {
      const saved = await duitkuService.saveSettings(db, req.body || {});
      if (req.body?.provider_preference) {
        await paymentService.setActiveProvider(db, req.body.provider_preference);
      }
      res.json({
        success: true,
        message: 'Pengaturan Payment Gateway Duitku berhasil disimpan.',
        data: {
          ...saved,
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Tes Koneksi Kredensial Duitku langsung ke API Duitku
   */
  async testDuitkuConnection(_req, res, next) {
    try {
      await duitkuService.loadFromDb(db);
      const result = await duitkuService.testConnection();
      res.json({
        success: result.ok,
        ...result
      });
    } catch (err) {
      res.json({
        success: false,
        ok: false,
        message: `Gagal menghubungi server Duitku: ${err.message}`
      });
    }
  }

  /**
   * Callback Resmi dari Xendit Invoice Webhook (diverifikasi via header x-callback-token)
   */
  async xenditCallback(req, res, next) {
    try {
      await xenditService.loadFromDb(db);
      const callbackToken = req.headers['x-callback-token'];
      if (!xenditService.verifyCallbackToken(callbackToken)) {
        return res.status(401).json({
          success: false,
          message: 'Callback token Xendit (x-callback-token) tidak valid.'
        });
      }

      const { id, external_id, status, amount, payment_method, payment_channel } = req.body || {};
      console.log('[XENDIT CALLBACK RECEIVED]', {
        id,
        external_id,
        status,
        amount,
        payment_method,
        payment_channel
      });

      const normalizedStatus = String(status || '').toUpperCase();
      if (normalizedStatus !== 'PAID' && normalizedStatus !== 'SETTLED') {
        return res.status(200).json({
          success: true,
          ignored: true,
          message: `Callback Xendit diterima dengan status=${status} (belum lunas).`
        });
      }

      let payment = external_id ? await db.payments.findByBookingId(external_id) : null;
      if (!payment && id) {
        payment = await db.payments.findByVaNumber(id);
      }
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: `Data pembayaran tidak ditemukan untuk order ${external_id || id}.`
        });
      }

      const result = await paymentService.processPaymentSuccess(
        payment.id,
        id || `XENDIT-${Date.now()}`
      );

      return res.status(200).json({
        success: true,
        message: 'Callback Xendit berhasil diproses. Booking CONFIRMED dan Tiket QR & PIN aktif.',
        data: {
          booking_id: result.booking.id,
          ticket_id: result.ticket?.id || null,
          xendit_invoice_id: id || null
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Status Konfigurasi Xendit (Aman — tanpa Secret Key)
   */
  async getXenditConfig(_req, res) {
    res.json({
      success: true,
      data: xenditService.getPublicStatus()
    });
  }

  /**
   * Ambil Pengaturan Xendit untuk Super Admin (Secret Key & Callback Token dimasking)
   */
  async getXenditSettings(_req, res, next) {
    try {
      await xenditService.loadFromDb(db);
      await paymentService.loadProviderFromDb(db);
      res.json({
        success: true,
        data: {
          ...xenditService.getAdminSettings(),
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Simpan Pengaturan Xendit dari Dashboard Super Admin
   */
  async updateXenditSettings(req, res, next) {
    try {
      const saved = await xenditService.saveSettings(db, req.body || {});
      if (req.body?.provider_preference) {
        await paymentService.setActiveProvider(db, req.body.provider_preference);
      }
      res.json({
        success: true,
        message: 'Pengaturan Payment Gateway Xendit berhasil disimpan.',
        data: {
          ...saved,
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Tes Koneksi Kredensial Xendit langsung ke API Xendit
   */
  async testXenditConnection(_req, res) {
    try {
      await xenditService.loadFromDb(db);
      const result = await xenditService.testConnection();
      res.json({
        success: result.ok,
        ...result
      });
    } catch (err) {
      res.json({
        success: false,
        ok: false,
        message: `Gagal menghubungi server Xendit: ${err.message}`
      });
    }
  }

  /**
   * Ambil Pengaturan Pembayaran Manual (Bank, Rekening, QRIS, WhatsApp Konfirmasi)
   */
  async getManualPaymentSettings(_req, res, next) {
    try {
      await paymentService.loadProviderFromDb(db);
      const manual = await getManualPaymentConfig();
      res.json({
        success: true,
        data: {
          ...manual,
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Simpan Pengaturan Pembayaran Manual dari Dashboard Super Admin
   */
  async updateManualPaymentSettings(req, res, next) {
    try {
      const prev = await getManualPaymentConfig();
      const body = req.body || {};
      const nextCfg = {
        bank_name: body.bank_name !== undefined ? String(body.bank_name).trim() : prev.bank_name,
        account_number: body.account_number !== undefined ? String(body.account_number).trim() : prev.account_number,
        account_holder: body.account_holder !== undefined ? String(body.account_holder).trim() : prev.account_holder,
        whatsapp_confirm: body.whatsapp_confirm !== undefined ? String(body.whatsapp_confirm).trim() : prev.whatsapp_confirm,
        email_confirm: body.email_confirm !== undefined ? String(body.email_confirm).trim() : prev.email_confirm,
        instructions: body.instructions !== undefined ? String(body.instructions).trim() : prev.instructions,
        qris_image_url: body.qris_image_url !== undefined ? String(body.qris_image_url).trim() : prev.qris_image_url
      };

      await db.settings.set('manual_payment_config', nextCfg);
      if (body.provider_preference) {
        await paymentService.setActiveProvider(db, body.provider_preference);
      }

      res.json({
        success: true,
        message: 'Informasi Pembayaran Manual berhasil disimpan.',
        data: {
          ...nextCfg,
          provider_preference: paymentService.getProviderPreference(),
          active_provider: paymentService.getActiveProvider()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Upload Gambar QRIS Pembayaran Manual (disimpan di volume uploads_data)
   */
  async uploadManualQris(req, res, next) {
    try {
      const { dataUrl } = req.body || {};
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ success: false, message: 'Gambar QRIS tidak ditemukan.' });
      }
      const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i.exec(dataUrl);
      if (!match) {
        return res.status(400).json({ success: false, message: 'Format gambar tidak valid. Gunakan JPG, PNG, atau WEBP.' });
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return res.status(413).json({ success: false, message: 'Ukuran gambar QRIS maksimal 5 MB.' });
      }
      const uploadDir = path.join(__dirname, '../../public/uploads/courts');
      fs.mkdirSync(uploadDir, { recursive: true });
      const filename = `qris-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      fs.writeFileSync(path.join(uploadDir, filename), buffer);
      res.json({
        success: true,
        url: `/uploads/courts/${filename}`
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Cek Status Pembayaran (otomatis sinkron dengan Duitku jika aktif & masih UNPAID)
   */
  async getStatus(req, res, next) {
    try {
      const { id } = req.params;
      let payment = await db.payments.findById(id);

      if (!payment) {
        return res.status(404).json({ success: false, message: 'Data pembayaran tidak ditemukan.' });
      }

      if (req.user && req.user.role === ROLES.CUSTOMER) {
        const booking = await db.bookings.findById(payment.booking_id);
        if (!isBookingOwner(booking, req.user)) {
          return res.status(403).json({
            success: false,
            message: 'Akses ditolak. Anda tidak berhak melihat status pembayaran ini.'
          });
        }
      }

      // Jika Duitku aktif dan status masih UNPAID, cek langsung ke Duitku transactionStatus
      if (payment.status !== 'PAID' && payment.va_bank === 'DUITKU_QRIS' && duitkuService.isConfigured()) {
        try {
          const dStatus = await duitkuService.checkTransactionStatus(payment.booking_id);
          if (dStatus && dStatus.isPaid) {
            const paidResult = await paymentService.processPaymentSuccess(
              payment.id,
              dStatus.reference || `DUITKU-SYNC-${Date.now()}`
            );
            payment = paidResult.payment;
          }
        } catch (syncErr) {
          console.warn('[DUITKU Status Sync Notice]', syncErr.message);
        }
      }

      // Jika Xendit aktif dan status masih UNPAID, cek langsung ke Xendit Invoice API
      if (payment.status !== 'PAID' && payment.va_bank === 'XENDIT_INVOICE' && xenditService.isConfigured()) {
        try {
          const xStatus = await xenditService.getInvoiceStatus(payment.va_number);
          if (xStatus && xStatus.isPaid) {
            const paidResult = await paymentService.processPaymentSuccess(
              payment.id,
              xStatus.id || `XENDIT-SYNC-${Date.now()}`
            );
            payment = paidResult.payment;
          }
        } catch (syncErr) {
          console.warn('[XENDIT Status Sync Notice]', syncErr.message);
        }
      }

      res.json({ success: true, data: payment });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new PaymentController();
