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
  constructor() {
    this._override = null;
  }

  async loadFromDb(db) {
    try {
      if (db?.settings?.get) {
        const saved = await db.settings.get('duitku_config');
        if (saved && typeof saved === 'object') {
          this._override = saved;
        }
      }
    } catch (err) {
      console.warn('[Duitku] Gagal memuat pengaturan dari DB:', err.message);
    }
    return this.getAdminSettings();
  }

  resetOverride() {
    this._override = null;
  }

  getConfig() {
    const ov = this._override || {};
    const enabled = ov.enabled !== undefined ? Boolean(ov.enabled) : true;
    const merchantCode = String(
      ov.merchant_code !== undefined && ov.merchant_code !== ''
        ? ov.merchant_code
        : (process.env.DUITKU_MERCHANT_CODE || '')
    ).trim();
    const apiKey = String(
      ov.api_key !== undefined && ov.api_key !== ''
        ? ov.api_key
        : (process.env.DUITKU_API_KEY || '')
    ).trim();
    const rawEnv = String(ov.env || process.env.DUITKU_ENV || 'sandbox').trim().toLowerCase();
    const env = rawEnv === 'production' ? 'production' : 'sandbox';
    const paymentMethod = String(ov.payment_method || process.env.DUITKU_PAYMENT_METHOD || 'SP').trim().toUpperCase();
    const publicBase = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5050}`).replace(/\/+$/, '');
    const callbackUrl = String(
      ov.callback_url || process.env.DUITKU_CALLBACK_URL || `${publicBase}/api/payments/duitku/callback`
    ).trim();
    const returnUrl = String(
      ov.return_url || process.env.DUITKU_RETURN_URL || publicBase
    ).trim();
    const baseUrl = env === 'production'
      ? 'https://passport.duitku.com'
      : 'https://sandbox.duitku.com';

    return {
      enabled,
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
    const { enabled, merchantCode, apiKey } = this.getConfig();
    return Boolean(enabled && merchantCode && apiKey);
  }

  getPublicStatus() {
    const cfg = this.getConfig();
    return {
      configured: this.isConfigured(),
      enabled: cfg.enabled,
      env: cfg.env,
      payment_method: cfg.paymentMethod,
      callback_url: cfg.callbackUrl,
      return_url: cfg.returnUrl
    };
  }

  getAdminSettings() {
    const cfg = this.getConfig();
    const maskedKey = cfg.apiKey
      ? `${'*'.repeat(Math.max(4, cfg.apiKey.length - 4))}${cfg.apiKey.slice(-4)}`
      : '';
    return {
      configured: this.isConfigured(),
      enabled: cfg.enabled,
      env: cfg.env,
      merchant_code: cfg.merchantCode,
      has_api_key: Boolean(cfg.apiKey),
      api_key_masked: maskedKey,
      payment_method: cfg.paymentMethod,
      callback_url: cfg.callbackUrl,
      return_url: cfg.returnUrl,
      source: this._override ? 'database' : (cfg.merchantCode || cfg.apiKey ? 'env' : 'none')
    };
  }

  async saveSettings(db, payload = {}) {
    const prev = this._override || {};
    const next = {
      enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : (prev.enabled !== undefined ? prev.enabled : true),
      env: String(payload.env || prev.env || process.env.DUITKU_ENV || 'sandbox').trim().toLowerCase() === 'production'
        ? 'production'
        : 'sandbox',
      merchant_code: payload.merchant_code !== undefined
        ? String(payload.merchant_code).trim()
        : (prev.merchant_code || ''),
      api_key: payload.clear_api_key
        ? ''
        : (payload.api_key && String(payload.api_key).trim()
            ? String(payload.api_key).trim()
            : (prev.api_key || '')),
      payment_method: String(payload.payment_method || prev.payment_method || process.env.DUITKU_PAYMENT_METHOD || 'SP')
        .trim()
        .toUpperCase() || 'SP',
      callback_url: payload.callback_url !== undefined
        ? String(payload.callback_url).trim()
        : (prev.callback_url || ''),
      return_url: payload.return_url !== undefined
        ? String(payload.return_url).trim()
        : (prev.return_url || '')
    };

    if (db?.settings?.set) {
      await db.settings.set('duitku_config', next);
    }
    this._override = next;
    return this.getAdminSettings();
  }

  async testConnection() {
    const cfg = this.getConfig();
    if (!cfg.merchantCode || !cfg.apiKey) {
      return {
        ok: false,
        message: 'Merchant Code dan API Key Duitku wajib diisi terlebih dahulu.'
      };
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const datetime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const amount = 10000;
    const signature = crypto
      .createHash('sha256')
      .update(`${cfg.merchantCode}${amount}${datetime}${cfg.apiKey}`)
      .digest('hex');

    const endpoint = `${cfg.baseUrl}/webapi/api/merchant/paymentmethod/getpaymentmethod`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchantcode: cfg.merchantCode,
        amount,
        datetime,
        signature
      })
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && String(data.responseCode) === '00') {
      const methods = Array.isArray(data.paymentFee) ? data.paymentFee.map(m => ({
        code: m.paymentMethod,
        name: m.paymentName,
        fee: m.totalFee
      })) : [];
      return {
        ok: true,
        env: cfg.env,
        message: `Koneksi ke Duitku (${cfg.env.toUpperCase()}) berhasil! ${methods.length} channel pembayaran tersedia.`,
        methods
      };
    }

    return {
      ok: false,
      env: cfg.env,
      message: `Koneksi Duitku gagal: ${data.Message || data.responseMessage || `HTTP ${response.status}`}`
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
