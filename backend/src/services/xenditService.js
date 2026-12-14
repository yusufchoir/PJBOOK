const crypto = require('crypto');

/**
 * =============================================================================
 * XENDIT PAYMENT GATEWAY SERVICE (INVOICE API V2, WEBHOOK & STATUS SYNC)
 * =============================================================================
 * Dokumentasi resmi: https://docs.xendit.co/apidocs
 * - Base URL  : https://api.xendit.co
 * - Auth      : HTTP Basic Auth (username = Secret API Key, password = kosong)
 * - Mode      : Otomatis terdeteksi dari prefix key (xnd_production_ vs xnd_development_)
 * - Webhook   : Diverifikasi via header `x-callback-token`
 */
class XenditService {
  constructor() {
    this._override = null;
  }

  async loadFromDb(db) {
    try {
      if (db?.settings?.get) {
        const saved = await db.settings.get('xendit_config');
        if (saved && typeof saved === 'object') {
          this._override = saved;
        }
      }
    } catch (err) {
      console.warn('[Xendit] Gagal memuat pengaturan dari DB:', err.message);
    }
    return this.getAdminSettings();
  }

  resetOverride() {
    this._override = null;
  }

  getConfig() {
    const ov = this._override || {};
    const enabled = ov.enabled !== undefined ? Boolean(ov.enabled) : true;
    const secretKey = String(
      ov.secret_key !== undefined && ov.secret_key !== ''
        ? ov.secret_key
        : (process.env.XENDIT_SECRET_KEY || '')
    ).trim();
    const callbackToken = String(
      ov.callback_token !== undefined && ov.callback_token !== ''
        ? ov.callback_token
        : (process.env.XENDIT_CALLBACK_TOKEN || '')
    ).trim();

    const env = secretKey.startsWith('xnd_production_') ? 'production' : 'sandbox';
    const publicBase = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5050}`).replace(/\/+$/, '');
    const callbackUrl = `${publicBase}/api/payments/xendit/callback`;
    const successRedirectUrl = String(
      ov.success_redirect_url || process.env.XENDIT_SUCCESS_REDIRECT_URL || publicBase
    ).trim();
    const failureRedirectUrl = String(
      ov.failure_redirect_url || process.env.XENDIT_FAILURE_REDIRECT_URL || publicBase
    ).trim();

    const rawMethods = ov.payment_methods !== undefined
      ? ov.payment_methods
      : (process.env.XENDIT_PAYMENT_METHODS || '');
    const paymentMethods = Array.isArray(rawMethods)
      ? rawMethods.map(m => String(m).trim().toUpperCase()).filter(Boolean)
      : String(rawMethods || '')
          .split(',')
          .map(m => m.trim().toUpperCase())
          .filter(Boolean);

    return {
      enabled,
      secretKey,
      callbackToken,
      env,
      baseUrl: 'https://api.xendit.co',
      callbackUrl,
      successRedirectUrl,
      failureRedirectUrl,
      paymentMethods
    };
  }

  isConfigured() {
    const { enabled, secretKey } = this.getConfig();
    return Boolean(enabled && secretKey);
  }

  createAuthHeader(secretKey) {
    return `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`;
  }

  maskSecret(val) {
    if (!val) return '';
    if (val.length <= 8) return `${'*'.repeat(Math.max(4, val.length - 2))}${val.slice(-2)}`;
    return `${val.slice(0, 8)}****${val.slice(-4)}`;
  }

  getPublicStatus() {
    const cfg = this.getConfig();
    return {
      configured: this.isConfigured(),
      enabled: cfg.enabled,
      env: cfg.env,
      callback_url: cfg.callbackUrl,
      success_redirect_url: cfg.successRedirectUrl,
      failure_redirect_url: cfg.failureRedirectUrl
    };
  }

  getAdminSettings() {
    const cfg = this.getConfig();
    return {
      configured: this.isConfigured(),
      enabled: cfg.enabled,
      env: cfg.env,
      has_secret_key: Boolean(cfg.secretKey),
      secret_key_masked: this.maskSecret(cfg.secretKey),
      has_callback_token: Boolean(cfg.callbackToken),
      callback_token_masked: this.maskSecret(cfg.callbackToken),
      callback_url: cfg.callbackUrl,
      success_redirect_url: cfg.successRedirectUrl,
      failure_redirect_url: cfg.failureRedirectUrl,
      payment_methods: cfg.paymentMethods,
      source: this._override ? 'database' : (cfg.secretKey || cfg.callbackToken ? 'env' : 'none')
    };
  }

  async saveSettings(db, payload = {}) {
    const prev = this._override || {};
    const next = {
      enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : (prev.enabled !== undefined ? prev.enabled : true),
      secret_key: payload.clear_secret_key
        ? ''
        : (payload.secret_key && String(payload.secret_key).trim()
            ? String(payload.secret_key).trim()
            : (prev.secret_key || '')),
      callback_token: payload.clear_callback_token
        ? ''
        : (payload.callback_token && String(payload.callback_token).trim()
            ? String(payload.callback_token).trim()
            : (prev.callback_token || '')),
      success_redirect_url: payload.success_redirect_url !== undefined
        ? String(payload.success_redirect_url).trim()
        : (prev.success_redirect_url || ''),
      failure_redirect_url: payload.failure_redirect_url !== undefined
        ? String(payload.failure_redirect_url).trim()
        : (prev.failure_redirect_url || ''),
      payment_methods: payload.payment_methods !== undefined
        ? payload.payment_methods
        : (prev.payment_methods || [])
    };

    if (db?.settings?.set) {
      await db.settings.set('xendit_config', next);
    }
    this._override = next;
    return this.getAdminSettings();
  }

  verifyCallbackToken(providedToken) {
    const cfg = this.getConfig();
    if (!cfg.callbackToken || !providedToken) return false;
    const providedBuf = Buffer.from(String(providedToken).trim(), 'utf8');
    const expectedBuf = Buffer.from(cfg.callbackToken, 'utf8');
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  }

  /**
   * Membuat Invoice di Xendit API v2 (/v2/invoices)
   * Mendukung QRIS, Virtual Account, E-Wallet, Kartu, dll.
   */
  async createInvoice(booking, expiryMinutes = 30) {
    const cfg = this.getConfig();
    if (!cfg.secretKey) {
      throw new Error('Xendit belum dikonfigurasi (XENDIT_SECRET_KEY kosong).');
    }

    const amount = Math.round(Number(booking.total_price) || 0);
    const externalId = String(booking.id);
    const invoiceDuration = Math.max(300, Math.min(86400, (Number(expiryMinutes) || 30) * 60));

    const payload = {
      external_id: externalId,
      amount,
      payer_email: booking.customer_email || 'customer@patrabooking.com',
      description: `Booking ${booking.court_name || 'Meeting Room'} (${booking.booking_date} ${String(booking.start_time || '').slice(0, 5)})`,
      invoice_duration: invoiceDuration,
      currency: 'IDR',
      success_redirect_url: cfg.successRedirectUrl,
      failure_redirect_url: cfg.failureRedirectUrl,
      customer: {
        given_names: booking.customer_name || 'Customer',
        email: booking.customer_email || 'customer@patrabooking.com',
        mobile_number: booking.customer_phone || '081200000000'
      },
      items: [
        {
          name: `${booking.court_name || 'Meeting Room'} (${booking.duration_hours || 1} Jam)`,
          quantity: 1,
          price: amount
        }
      ]
    };

    if (cfg.paymentMethods.length > 0) {
      payload.payment_methods = cfg.paymentMethods;
    }

    const response = await fetch(`${cfg.baseUrl}/v2/invoices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.createAuthHeader(cfg.secretKey)
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) {
      const msg = data.message || data.error_code || `HTTP ${response.status}`;
      throw new Error(`Xendit Create Invoice gagal: ${msg}`);
    }

    return {
      provider: 'XENDIT',
      env: cfg.env,
      invoiceId: data.id,
      externalId: data.external_id || externalId,
      invoiceUrl: data.invoice_url || '',
      status: data.status || 'PENDING',
      amount: data.amount || amount,
      expiryDate: data.expiry_date || null
    };
  }

  /**
   * Cek status Invoice langsung ke Xendit (/v2/invoices/:id)
   */
  async getInvoiceStatus(invoiceId) {
    const cfg = this.getConfig();
    if (!cfg.secretKey || !invoiceId) {
      return { configured: false, isPaid: false };
    }

    const response = await fetch(`${cfg.baseUrl}/v2/invoices/${encodeURIComponent(invoiceId)}`, {
      method: 'GET',
      headers: {
        Authorization: this.createAuthHeader(cfg.secretKey)
      }
    });

    const data = await response.json().catch(() => ({}));
    const status = String(data.status || '').toUpperCase();
    return {
      configured: true,
      id: data.id || invoiceId,
      externalId: data.external_id || '',
      status,
      amount: data.amount || 0,
      isPaid: status === 'PAID' || status === 'SETTLED'
    };
  }

  /**
   * Tes koneksi kredensial Xendit melalui endpoint GET /balance
   */
  async testConnection() {
    const cfg = this.getConfig();
    if (!cfg.secretKey) {
      return {
        ok: false,
        message: 'Secret API Key Xendit wajib diisi terlebih dahulu.'
      };
    }

    const response = await fetch(`${cfg.baseUrl}/balance`, {
      method: 'GET',
      headers: {
        Authorization: this.createAuthHeader(cfg.secretKey)
      }
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && data.balance !== undefined) {
      return {
        ok: true,
        env: cfg.env,
        balance: data.balance,
        message: `Koneksi ke Xendit (${cfg.env.toUpperCase()}) berhasil! Saldo akun: Rp ${Number(data.balance).toLocaleString('id-ID')}.`
      };
    }

    return {
      ok: false,
      env: cfg.env,
      message: `Koneksi Xendit gagal: ${data.message || data.error_code || `HTTP ${response.status}`}`
    };
  }
}

module.exports = new XenditService();
