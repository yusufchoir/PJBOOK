const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Super Admin only: Financial & business reports
router.get('/dashboard-stats', authenticate, requireRole(ROLES.SUPER_ADMIN), reportController.getDashboardStats);
router.get('/export', authenticate, requireRole(ROLES.SUPER_ADMIN), reportController.exportReport);

module.exports = router;
