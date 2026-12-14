const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, requireRole } = require('../middleware/auth');
const { verifyPaymentWebhook } = require('../middleware/webhookAuth');
const { ROLES } = require('../config/constants');

// Webhook endpoint called by payment gateway (HMAC signature / shared secret)
router.post('/webhook', verifyPaymentWebhook, paymentController.webhook);

// Callback resmi dari Duitku.com (diverifikasi dengan MD5 signature Duitku)
router.post('/duitku/callback', paymentController.duitkuCallback);

// Info status konfigurasi Duitku (tanpa API Key)
router.get('/duitku/config', paymentController.getDuitkuConfig);

// Pengaturan Duitku khusus Super Admin (simpan ke DB & tes koneksi)
router.get(
  '/duitku/settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.getDuitkuSettings
);
router.put(
  '/duitku/settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.updateDuitkuSettings
);
router.post(
  '/duitku/test',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.testDuitkuConnection
);

// Callback resmi dari Xendit (diverifikasi dengan header x-callback-token)
router.post('/xendit/callback', paymentController.xenditCallback);

// Info status konfigurasi Xendit (tanpa Secret Key)
router.get('/xendit/config', paymentController.getXenditConfig);

// Pengaturan Xendit khusus Super Admin (simpan ke DB & tes koneksi)
router.get(
  '/xendit/settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.getXenditSettings
);
router.put(
  '/xendit/settings',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.updateXenditSettings
);
router.post(
  '/xendit/test',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  paymentController.testXenditConnection
);

// Approval pembayaran manual oleh Admin / Super Admin
router.post(
  '/approve-booking/:booking_id',
  authenticate,
  requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  paymentController.approveByBooking
);

// Simulator endpoint for instant one-click payment testing (authenticated & feature-flagged)
router.post('/:payment_id/simulate', authenticate, paymentController.simulatePay);
router.post('/:payment_id/simulate-pay', authenticate, paymentController.simulatePay);

// Status check (authenticated & ownership-checked)
router.get('/:id', authenticate, paymentController.getStatus);

module.exports = router;
