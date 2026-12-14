const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');
const { verifyPaymentWebhook } = require('../middleware/webhookAuth');

// Webhook endpoint called by payment gateway (HMAC signature / shared secret)
router.post('/webhook', verifyPaymentWebhook, paymentController.webhook);

// Simulator endpoint for instant one-click payment testing (authenticated & feature-flagged)
router.post('/:payment_id/simulate', authenticate, paymentController.simulatePay);
router.post('/:payment_id/simulate-pay', authenticate, paymentController.simulatePay);

// Status check (authenticated & ownership-checked)
router.get('/:id', authenticate, paymentController.getStatus);

module.exports = router;
