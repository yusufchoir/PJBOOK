const crypto = require('crypto');

/**
 * =============================================================================
 * DUITKU PAYMENT GATEWAY SERVICE (API V2 INQUIRY, CALLBACK & STATUS CHECK)
 * =============================================================================
 * Dokumentasi resmi: https://docs.duitku.com/api/id/
 * - Sandbox   : https://sandbox.duitku.com
 * - Production: https://passport.duitku.com
 *
 * Signature Inquiry V2 : MD5(merchantCode + merchantOrderId + paymentAmount + apiKey)
 * Signature Callback   : MD5(merchantCode + amount + merchantOrderId + apiKey)
 * Signature Status     : MD5(merchantCode + merchantOrderId + apiKey)
 */
class DuitkuService {
  getConfig() {
    const merchantCode = (process.env.DUITKU_MERCHANT_CODE || '').trim();
    const apiKey = (process.env.DUITKU_API_KEY || '').trim();
    const env = (process.env.DUITKU_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';
    const paymentMethod = (process.env.DUITKU_PAYMENT_METHOD || 'SP').trim().toUpperCase();
    const publicBase = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5050}`).replace(/\/+$/, '');
    const callbackUrl = (process.env.DUITKU_CALLBACK_URL || `${publicBase}/api/payments/duitku/callback`).trim();
    const returnUrl = (process.env.DUITKU_RETURN_URL || publicBase).trim();
    const baseUrl = env === 'production'
      ? 'https://passport.duitku.com'
      : 'https://sandbox.duitku.com';

    return {
      merchantCode,
      apiKey,
      env,
      paymentMethod,
      callbackUrl,
      returnUrl,
      baseUrl
    };
  }

  isConfigured() {
    const { merchantCode, apiKey } = this.getConfig();
    return Boolean(merchantCode && apiKey);
  }

  getPublicStatus() {
    const cfg = this.getConfig();
    return {
      configured: this.isConfigured(),
      env: cfg.env,
      payment_method: cfg.paymentMethod,
      callback_url: cfg.callbackUrl,
      return_url: cfg.returnUrl
    };
  }

  md5(str) {
    return crypto.createHash('md5').update(String(str)).digest('hex');
  }

  createInquirySignature(merchantCode, merchantOrderId, paymentAmount, apiKey) {
    return this.md5(`${merchantCode}${merchantOrderId}${paymentAmount}${apiKey}`);
  }

  createCallbackSignature(merchantCode, amount, merchantOrderId, apiKey) {
    return this.md5(`${merchantCode}${amount}${merchantOrderId}${apiKey}`);
  }

  createStatusSignature(merchantCode, merchantOrderId, apiKey) {
    return this.md5(`${merchantCode}${merchantOrderId}${apiKey}`);
  }

  verifyCallbackSignature({ merchantCode, amount, merchantOrderId, signature }) {
    const cfg = this.getConfig();
    if (!cfg.merchantCode || !cfg.apiKey) return false;
    if (!merchantCode || amount === undefined || !merchantOrderId || !signature) return false;
    if (String(merchantCode) !== cfg.merchantCode) return false;

    const expected = this.createCallbackSignature(cfg.merchantCode, amount, merchantOrderId, cfg.apiKey);
    const providedBuf = Buffer.from(String(signature).toLowerCase(), 'utf8');
    const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8');
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  }

  /**
   * Membuat transaksi di Duitku API V2 Inquiry (default channel QRIS: SP / NQ / GQ)
   */
  async createTransaction(booking, expiryMinutes = 30) {
    const cfg = this.getConfig();
    if (!cfg.merchantCode || !cfg.apiKey) {
      throw new Error('Duitku belum dikonfigurasi (DUITKU_MERCHANT_CODE / DUITKU_API_KEY kosong).');
    }

    const paymentAmount = Math.round(Number(booking.total_price) || 0);
    const merchantOrderId = String(booking.id);
    const signature = this.createInquirySignature(
      cfg.merchantCode,
      merchantOrderId,
      paymentAmount,
      cfg.apiKey
    );

    const payload = {
      merchantCode: cfg.merchantCode,
      paymentAmount,
      paymentMethod: cfg.paymentMethod,
      merchantOrderId,
      productDetails: `Booking ${booking.court_name || 'Meeting Room'} (${booking.booking_date} ${String(booking.start_time || '').slice(0, 5)})`,
      additionalParam: '',
      merchantUserInfo: booking.customer_name || 'Customer',
      customerVaName: (booking.customer_name || 'Customer').slice(0, 20),
      email: booking.customer_email || 'customer@patrabooking.com',
      phoneNumber: booking.customer_phone || '081200000000',
      itemDetails: [
        {
          name: `${booking.court_name || 'Meeting Room'} (${booking.duration_hours || 1} Jam)`,
          price: paymentAmount,
          quantity: 1
        }
      ],
      callbackUrl: cfg.callbackUrl,
      returnUrl: cfg.returnUrl,
      signature,
      expiryPeriod: Math.max(5, Math.min(1440, Number(expiryMinutes) || 30))
    };

    const endpoint = `${cfg.baseUrl}/webapi/api/merchant/v2/inquiry`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || (data.statusCode && data.statusCode !== '00')) {
      const msg = data.Message || data.statusMessage || `HTTP ${response.status}`;
      throw new Error(`Duitku Inquiry gagal: ${msg}`);
    }

    return {
      provider: 'DUITKU',
      env: cfg.env,
      paymentMethod: cfg.paymentMethod,
      merchantOrderId,
      reference: data.reference || '',
      paymentUrl: data.paymentUrl || '',
      vaNumber: data.vaNumber || '',
      qrString: data.qrString || '',
      amount: data.amount || paymentAmount,
      statusCode: data.statusCode || '00',
      statusMessage: data.statusMessage || 'SUCCESS'
    };
  }

  /**
   * Cek status transaksi langsung ke Duitku (berguna untuk sinkronisasi otomatis / localhost)
   */
  async checkTransactionStatus(merchantOrderId) {
    const cfg = this.getConfig();
    if (!cfg.merchantCode || !cfg.apiKey) {
      return { configured: false, isPaid: false };
    }

    const signature = this.createStatusSignature(cfg.merchantCode, merchantOrderId, cfg.apiKey);
    const endpoint = `${cfg.baseUrl}/webapi/api/merchant/transactionStatus`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchantCode: cfg.merchantCode,
        merchantOrderId: String(merchantOrderId),
        signature
      })
    });

    const data = await response.json().catch(() => ({}));
    return {
      configured: true,
      statusCode: data.statusCode || '',
      statusMessage: data.statusMessage || '',
      reference: data.reference || '',
      amount: data.amount || 0,
      isPaid: String(data.statusCode) === '00'
    };
  }
}

module.exports = new DuitkuService();
