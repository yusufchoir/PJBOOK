const crypto = require('crypto');
const db = require('../db');

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies payment gateway webhook via HMAC-SHA256 signature (`x-webhook-signature`)
 * or shared secret header (`x-webhook-secret`).
 */
function verifyPaymentWebhook(req, res, next) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET ? process.env.PAYMENT_WEBHOOK_SECRET.trim() : '';
  if (!secret) {
    return res.status(503).json({
      success: false,
      message: 'PAYMENT_WEBHOOK_SECRET belum dikonfigurasi.'
    });
  }

  const signatureHeader = String(req.headers['x-webhook-signature'] || '').trim();
  const secretHeader = String(req.headers['x-webhook-secret'] || '').trim();

  if (secretHeader && timingSafeEqualStr(secretHeader, secret)) {
    return next();
  }

  if (signatureHeader) {
    const normalizedSig = signatureHeader.replace(/^sha256=/i, '').toLowerCase();
    const payloadBuf = req.rawBody && Buffer.isBuffer(req.rawBody)
      ? req.rawBody
      : Buffer.from(JSON.stringify(req.body || {}));
    const expectedHex = crypto.createHmac('sha256', secret).update(payloadBuf).digest('hex').toLowerCase();

    if (timingSafeEqualStr(normalizedSig, expectedHex)) {
      return next();
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Signature atau secret webhook pembayaran tidak valid.'
  });
}

/**
 * Verifies Hikvision HTTP Listening / Alarm Host webhook requests using
 * optional IP allowlist, shared secret header/query, or registered device IP.
 */
async function verifyHikvisionWebhook(req, res, next) {
  try {
    const clientIp = String(req.ip || req.socket?.remoteAddress || '')
      .replace(/^::ffff:/, '')
      .trim();

    const secret = process.env.HIKVISION_WEBHOOK_SECRET ? process.env.HIKVISION_WEBHOOK_SECRET.trim() : '';
    const allowedIps = (process.env.HIKVISION_ALLOWED_IPS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const providedSecret = String(
      req.headers['x-hikvision-secret'] ||
      req.headers['x-device-key'] ||
      req.query?.token ||
      ''
    ).trim();

    if (allowedIps.length > 0 && !allowedIps.includes(clientIp)) {
      return res.status(403).json({
        success: false,
        message: 'IP pengirim tidak diizinkan untuk webhook Hikvision.'
      });
    }

    if (secret) {
      if (!providedSecret || !timingSafeEqualStr(providedSecret, secret)) {
        return res.status(401).json({
          success: false,
          message: 'Secret webhook Hikvision tidak valid.'
        });
      }
      return next();
    }

    // Fallback saat secret & allowlist tidak disetel: harus berasal dari IP device terdaftar
    if (allowedIps.length === 0) {
      const deviceByIp = clientIp ? await db.iotDevices.findByIp(clientIp) : null;
      if (!deviceByIp) {
        return res.status(403).json({
          success: false,
          message: 'Pengirim webhook Hikvision tidak dikenali (konfigurasikan HIKVISION_WEBHOOK_SECRET atau HIKVISION_ALLOWED_IPS).'
        });
      }

      if (req.headers['x-device-key'] && deviceByIp.api_key) {
        if (!timingSafeEqualStr(String(req.headers['x-device-key']).trim(), String(deviceByIp.api_key))) {
          return res.status(401).json({
            success: false,
            message: 'Kunci perangkat Hikvision tidak valid.'
          });
        }
      }
    }

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  timingSafeEqualStr,
  verifyPaymentWebhook,
  verifyHikvisionWebhook
};
