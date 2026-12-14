const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Authenticated customer / staff online booking
router.post('/', authenticate, bookingController.create);

// Walk-in booking at venue counter (Admin & Super Admin)
router.post('/walk-in', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), bookingController.walkIn);

// Booking listing (Admin/Super Admin see all; Customer sees own bookings)
router.get('/', authenticate, bookingController.getAll);

// Booking detail & ticket retrieval (Owner or Admin/Super Admin)
router.get('/:id', authenticate, bookingController.getById);
router.delete('/:id', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), bookingController.delete);

module.exports = router;
