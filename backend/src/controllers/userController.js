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
      const { name, phone, role, password, is_active } = req.body;

      const updateData = {};
      if (name) updateData.name = name;
      if (phone) updateData.phone = phone;
      if (role) updateData.role = role;
      if (is_active !== undefined) updateData.is_active = is_active;
      if (password) {
        updateData.password_hash = await bcrypt.hash(password, 10);
      }

      const updated = await db.users.update(id, updateData);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
      }

      const { password_hash: _, ...safeUser } = updated;
      res.json({ success: true, message: 'Data staf berhasil diperbarui.', data: safeUser });
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const success = await db.users.delete(id);
      if (!success) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
      }
      res.json({ success: true, message: 'Akun staf berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new UserController();
