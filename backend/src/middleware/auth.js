const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../db');

const WEAK_SECRETS = new Set([
  'patrabooking_secret_jwt_key_2026_super_secure',
  'changeme',
  'secret',
  'ganti-dengan-string-acak-panjang'
]);

function resolveJwtSecret() {
  const envSecret = process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : '';

  if (process.env.NODE_ENV === 'production') {
    if (!envSecret || envSecret.length < 32 || WEAK_SECRETS.has(envSecret)) {
      console.error(
        '\n[FATAL][AUTH] JWT_SECRET belum diisi atau terlalu pendek (< 32 karakter) di mode production.\n' +
        'Solusi di Coolify: buka tab Environment Variables, tambahkan JWT_SECRET minimal 32 karakter (contoh: openssl rand -hex 32), lalu klik Redeploy.\n'
      );
      throw new Error('JWT_SECRET wajib disetel (minimal 32 karakter dan bukan nilai default) pada mode production.');
    }
    return envSecret;
  }

  if (!envSecret) {
    console.warn('[AUTH] JWT_SECRET tidak disetel — menggunakan secret acak sementara (dev/test only).');
    return crypto.randomBytes(32).toString('hex');
  }

  if (WEAK_SECRETS.has(envSecret)) {
    console.warn('[AUTH] Peringatan: JWT_SECRET masih menggunakan nilai contoh/lemah. Segera ganti dengan string acak.');
  }

  return envSecret;
}

const JWT_SECRET = resolveJwtSecret();

async function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Autentikasi diperlukan. Token tidak ditemukan.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db.users.findById(decoded.id);

    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'Sesi tidak valid atau akun dinonaktifkan.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Token kadaluwarsa atau tidak valid.' });
  }
}

async function optionalAuthenticate(req, _res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db.users.findById(decoded.id);
    if (user && user.is_active) {
      req.user = user;
    }
  } catch (_) {
    // Abaikan token tidak valid untuk endpoint opsional
  }

  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Tidak terautentikasi.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Fitur ini hanya dapat diakses oleh role: ${allowedRoles.join(', ')}.`
      });
    }

    next();
  };
}

module.exports = { authenticate, optionalAuthenticate, requireRole, JWT_SECRET };
