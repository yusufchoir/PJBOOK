const bcrypt = require('bcryptjs');
const db = require('../db');

class UserController {
  async getAll(req, res, next) {
    try {
      const users = await db.users.findAll();
      res.json({ success: true, count: users.length, data: users });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const { name, email, password, role = 'ADMIN', phone } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi.' });
      }

      const existing = await db.users.findByEmail(email);
      if (existing) {
        return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
      }

      const password_hash = await bcrypt.hash(password, 10);
      const newUser = await db.users.create({
        name,
        email,
        password_hash,
        role,
        phone
      });

      const { password_hash: _, ...safeUser } = newUser;
      res.status(201).json({ success: true, message: 'Akun staf berhasil dibuat.', data: safeUser });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, email, phone, role, password, is_active } = req.body;

      const existingUser = await db.users.findById(id);
      if (!existingUser) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
      }

      const updateData = {};
      if (name !== undefined && String(name).trim()) updateData.name = String(name).trim();
      if (email !== undefined && String(email).trim() && String(email).trim() !== existingUser.email) {
        const dup = await db.users.findByEmail(String(email).trim());
        if (dup && Number(dup.id) !== Number(id)) {
          return res.status(409).json({ success: false, message: 'Email sudah digunakan oleh pengguna lain.' });
        }
        updateData.email = String(email).trim();
      }
      if (phone !== undefined) updateData.phone = phone;
      if (role) updateData.role = role;
      if (is_active !== undefined) updateData.is_active = is_active;
      if (password && String(password).trim()) {
        updateData.password_hash = await bcrypt.hash(String(password).trim(), 10);
      }

      const updated = await db.users.update(id, updateData);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
      }

      const { password_hash: _, ...safeUser } = updated;
      res.json({ success: true, message: 'Data pengguna berhasil diperbarui.', data: safeUser });
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      if (req.user && Number(id) === Number(req.user.id)) {
        return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang digunakan untuk login.' });
      }
      const success = await db.users.delete(id);
      if (!success) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
      }
      res.json({ success: true, message: 'Akun pengguna berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new UserController();
