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
   * 3. Login / Registrasi Otomatis via Akun Google (Simulasi Demo)
   */
  async googleLogin(req, res, next) {
    try {
      if (!isDemoModeEnabled()) {
        return res.status(403).json({
          success: false,
          message: 'Login Google simulasi dinonaktifkan pada mode produksi.'
        });
      }

      const { email, name, phone } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email akun Google wajib disertakan.'
        });
      }

      const cleanEmail = email.trim().toLowerCase();
      let user = await db.users.findByEmail(cleanEmail);

      if (user && user.role !== ROLES.CUSTOMER) {
        return res.status(403).json({
          success: false,
          message: 'Akun staff/admin tidak dapat masuk melalui login Google simulasi.'
        });
      }

      // Jika akun Google belum ada di database, otomatis buatkan akun CUSTOMER baru
      if (!user) {
        const displayName = name
          ? name.trim()
          : cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

        const randomHash = await bcrypt.hash(`google_oauth_${Date.now()}`, 10);
        user = await db.users.create({
          name: displayName,
          email: cleanEmail,
          password_hash: randomHash,
          role: 'CUSTOMER',
          phone: phone || '081299887766'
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
          phone: user.phone || '081299887766',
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

module.exports = new AuthController();
