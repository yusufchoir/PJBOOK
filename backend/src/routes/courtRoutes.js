const express = require('express');
const router = express.Router();
const courtController = require('../controllers/courtController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// Public access for checking courts & availability
router.get('/', courtController.getAll);
router.get('/:id', courtController.getById);
router.get('/:id/slots', courtController.getSlots);

// Super Admin only: Master Data Courts Management & Multi-Image Upload
router.post('/upload-images', authenticate, requireRole(ROLES.SUPER_ADMIN), courtController.uploadImages);
router.post('/', authenticate, requireRole(ROLES.SUPER_ADMIN), courtController.create);
router.put('/:id', authenticate, requireRole(ROLES.SUPER_ADMIN), courtController.update);
router.delete('/:id', authenticate, requireRole(ROLES.SUPER_ADMIN), courtController.delete);

module.exports = router;
