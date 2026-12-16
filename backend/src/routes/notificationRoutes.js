const express = require('express');
const router = express.Router();
const db = require('../db');
const emailService = require('../services/emailService');
const reminderService = require('../services/reminderService');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Ambil pengaturan SMTP Email Notifikasi (Super Admin)
router.get(
  '/email-settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      await emailService.loadFromDb(db);
      res.json({
        success: true,
        data: emailService.getSafeConfig()
      });
    } catch (err) {
      next(err);
    }
  }
);

// Simpan pengaturan SMTP Email Notifikasi (Super Admin)
router.put(
  '/email-settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const saved = await emailService.saveConfig(db, req.body || {});
      res.json({
        success: true,
        message: 'Konfigurasi Email SMTP (Notifikasi Pengingat 15 Menit) berhasil disimpan.',
        data: saved
      });
    } catch (err) {
      next(err);
    }
  }
);

// Kirim Email Uji Coba Notifikasi 15 Menit (Super Admin)
router.post(
  '/email-settings/test',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  async (req, res) => {
    try {
      await emailService.loadFromDb(db);
      const targetEmail = req.body?.to || req.user?.email || '';
      const result = await emailService.sendTestEmail(targetEmail);
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: `Gagal mengirim email uji coba: ${err.message}`
      });
    }
  }
);

// Jalankan pengecekan pengingat 15 menit secara manual sekarang (Admin / Super Admin)
router.post(
  '/check-reminders',
  authenticate,
  requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      await emailService.loadFromDb(db);
      const result = await reminderService.checkAndSend15MinAlarms(db);
      res.json({
        success: true,
        message: `Pengecekan selesai. Diperiksa: ${result.checked} booking, terkirim: ${result.sent} email.`,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
