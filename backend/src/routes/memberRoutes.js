const express = require('express');
const router = express.Router();
const memberController = require('../controllers/memberController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Staff / Super Admin only
router.get('/', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.getAllMembers);
router.get('/:id/qris', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.getMemberQris);
router.get('/:id', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.getMemberById);
router.post('/', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.createMember);
router.put('/:id', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.updateMember);
router.post('/:id/renew', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), memberController.renewMembership);
router.delete('/:id', authenticate, requireRole(ROLES.SUPER_ADMIN), memberController.deleteMember);

module.exports = router;
