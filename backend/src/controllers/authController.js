const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');
const { ROLES, isDemoModeEnabled } = require('../config/constants');

class AuthController {
  /**
   * 1. Login Email & Password (CUSTOMER, ADMIN, SUPER_ADMIN)
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email dan password wajib diisi.' });
      }

      const user = await db.users.findByEmail(email.trim());
      if (!user) {
        return res.status(401).json({ success: false, message: 'Email belum terdaftar atau password salah.' });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Email atau password salah.' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        message: 'Login berhasil.',
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          address: user.address || ''
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 2. Registrasi Akun Pelanggan Baru (CUSTOMER)
   */
  async register(req, res, next) {
    try {
      const { name, email, password, phone } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Nama lengkap, alamat email, dan password wajib diisi.'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password minimal harus terdiri dari 6 karakter.'
        });
      }

      const cleanEmail = email.trim().toLowerCase();
      const existing = await db.users.findByEmail(cleanEmail);
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Alamat email ini sudah terdaftar. Silakan langsung login.'
        });
      }

      const password_hash = await bcrypt.hash(password, 10);
      const newUser = await db.users.create({
        name: name.trim(),
        email: cleanEmail,
        password_hash,
        role: 'CUSTOMER',
        phone: phone ? phone.trim() : '+6281200000000'
      });

      const token = jwt.sign(
        { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.status(201).json({
        success: true,
        message: 'Registrasi berhasil! Selamat datang di PJBOOK / PatraBooking.',
        token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          phone: newUser.phone
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Ambil GOOGLE_CLIENT_ID aktif (prioritas: DB settings -> env GOOGLE_CLIENT_ID)
   */
  async resolveGoogleClientId() {
    try {
      if (db.settings && typeof db.settings.get === 'function') {
        const saved = await db.settings.get('google_oauth_config');
        if (saved && typeof saved === 'object' && saved.client_id) {
          return {
            client_id: String(saved.client_id).trim(),
            enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
            source: 'database'
          };
        }
      }
    } catch (_) {}
    const envClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
    return {
      client_id: envClientId,
      enabled: Boolean(envClientId),
      source: envClientId ? 'env' : 'none'
    };
  }

  /**
   * 3a. Public Google OAuth Config (hanya Client ID, aman untuk frontend)
   */
  async getGoogleConfig(req, res, next) {
    try {
      const cfg = await authController.resolveGoogleClientId();
      res.json({
        success: true,
        data: {
          configured: Boolean(cfg.enabled && cfg.client_id),
          client_id: cfg.enabled ? cfg.client_id : ''
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 3b. Super Admin: Ambil Pengaturan Google OAuth
   */
  async getGoogleSettings(req, res, next) {
    try {
      const cfg = await authController.resolveGoogleClientId();
      res.json({
        success: true,
        data: {
          configured: Boolean(cfg.enabled && cfg.client_id),
          enabled: cfg.enabled,
          client_id: cfg.client_id,
          source: cfg.source
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 3c. Super Admin: Simpan Pengaturan Google OAuth
   */
  async updateGoogleSettings(req, res, next) {
    try {
      const client_id = String(req.body?.client_id || '').trim();
      const enabled = req.body?.enabled !== undefined ? Boolean(req.body.enabled) : Boolean(client_id);
      if (db.settings && typeof db.settings.set === 'function') {
        await db.settings.set('google_oauth_config', { client_id, enabled });
      }
      res.json({
        success: true,
        message: 'Konfigurasi Google OAuth berhasil disimpan.',
        data: {
          configured: Boolean(enabled && client_id),
          enabled,
          client_id,
          source: 'database'
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 3. Login / Registrasi Otomatis via Akun Google Resmi (Google OAuth 2.0 / GIS)
   */
  async googleLogin(req, res, next) {
    try {
      const { access_token, credential } = req.body || {};

      if (!access_token && !credential) {
        return res.status(400).json({
          success: false,
          message: 'Token autentikasi Google tidak ditemukan. Silakan pilih akun Google melalui popup resmi.'
        });
      }

      const cfg = await authController.resolveGoogleClientId();
      let googleEmail = '';
      let googleName = '';

      if (access_token) {
        // Verifikasi access_token langsung ke Google OAuth2 UserInfo API
        const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${access_token}` },
          signal: AbortSignal.timeout(8000)
        });
        if (!gRes.ok) {
          return res.status(401).json({
            success: false,
            message: 'Sesi Google tidak valid atau sudah kedaluwarsa. Silakan coba login ulang.'
          });
        }
        const profile = await gRes.json();
        if (!profile.email || profile.email_verified === false) {
          return res.status(401).json({
            success: false,
            message: 'Email akun Google belum terverifikasi.'
          });
        }
        googleEmail = String(profile.email).trim().toLowerCase();
        googleName = String(profile.name || profile.given_name || '').trim();
      } else if (credential) {
        // Verifikasi ID token (JWT) via Google TokenInfo endpoint
        const tRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
          signal: AbortSignal.timeout(8000)
        });
        if (!tRes.ok) {
          return res.status(401).json({
            success: false,
            message: 'Token Google tidak valid. Silakan coba login ulang.'
          });
        }
        const info = await tRes.json();
        if (cfg.client_id && info.aud && info.aud !== cfg.client_id) {
          return res.status(401).json({
            success: false,
            message: 'Google Client ID tidak cocok dengan konfigurasi server.'
          });
        }
        if (!info.email || info.email_verified === 'false') {
          return res.status(401).json({
            success: false,
            message: 'Email akun Google belum terverifikasi.'
          });
        }
        googleEmail = String(info.email).trim().toLowerCase();
        googleName = String(info.name || info.given_name || '').trim();
      }

      let user = await db.users.findByEmail(googleEmail);

      if (user && user.role !== ROLES.CUSTOMER) {
        return res.status(403).json({
          success: false,
          message: 'Akun staff/admin tidak dapat masuk melalui login Google pelanggan.'
        });
      }

      // Jika akun Google belum ada di database, otomatis buatkan akun CUSTOMER baru
      if (!user) {
        const displayName = googleName
          || googleEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

        const randomHash = await bcrypt.hash(`google_oauth_${Date.now()}_${Math.random()}`, 10);
        user = await db.users.create({
          name: displayName,
          email: googleEmail,
          password_hash: randomHash,
          role: 'CUSTOMER',
          phone: ''
        });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        auth_provider: 'GOOGLE',
        message: `Berhasil masuk dengan akun Google (${user.email}).`,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone || '',
          address: user.address || ''
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 4. Profil User Aktif
   */
  async me(req, res, next) {
    try {
      res.json({
        success: true,
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          phone: req.user.phone,
          address: req.user.address || ''
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 5. Update Profil Akun (No. WhatsApp, Alamat Rumah, & Ganti Password)
   */
  async updateProfile(req, res, next) {
    try {
      const { phone, address, current_password, new_password } = req.body || {};
      const user = await db.users.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });
      }

      const updateData = {};
      if (phone !== undefined) {
        const cleanPhone = String(phone).trim();
        if (!cleanPhone) {
          return res.status(400).json({ success: false, message: 'Nomor WhatsApp tidak boleh kosong.' });
        }
        updateData.phone = cleanPhone;
      }

      if (address !== undefined) {
        updateData.address = String(address).trim();
      }

      if (new_password && String(new_password).trim()) {
        const cleanNewPass = String(new_password);
        if (cleanNewPass.length < 6) {
          return res.status(400).json({ success: false, message: 'Password baru minimal terdiri dari 6 karakter.' });
        }
        if (!current_password) {
          return res.status(400).json({ success: false, message: 'Masukkan password lama terlebih dahulu untuk mengganti password.' });
        }
        const isCurrentValid = await bcrypt.compare(String(current_password), user.password_hash);
        if (!isCurrentValid) {
          return res.status(400).json({ success: false, message: 'Password lama yang Anda masukkan salah.' });
        }
        updateData.password_hash = await bcrypt.hash(cleanNewPass, 10);
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ success: false, message: 'Tidak ada perubahan data yang dikirim.' });
      }

      const updated = await db.users.update(user.id, updateData);
      res.json({
        success: true,
        message: updateData.password_hash
          ? 'Profil dan password berhasil diperbarui.'
          : 'Pengaturan akun berhasil diperbarui.',
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          phone: updated.phone,
          address: updated.address || ''
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

const authController = new AuthController();
module.exports = authController;
