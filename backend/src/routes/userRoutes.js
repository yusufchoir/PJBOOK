const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Super Admin only: Staff Account Management
router.get('/', authenticate, requireRole(ROLES.SUPER_ADMIN), userController.getAll);
router.post('/', authenticate, requireRole(ROLES.SUPER_ADMIN), userController.create);
router.put('/:id', authenticate, requireRole(ROLES.SUPER_ADMIN), userController.update);
router.delete('/:id', authenticate, requireRole(ROLES.SUPER_ADMIN), userController.delete);

module.exports = router;
