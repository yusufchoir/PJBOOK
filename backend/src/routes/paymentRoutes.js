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
