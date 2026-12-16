const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

router.post('/login', authController.login);
router.post('/register', authController.register);
router.post('/google', authController.googleLogin);
router.get('/google-config', authController.getGoogleConfig);
router.get('/google-settings', authenticate, requireRole(ROLES.SUPER_ADMIN), authController.getGoogleSettings);
router.put('/google-settings', authenticate, requireRole(ROLES.SUPER_ADMIN), authController.updateGoogleSettings);
router.get('/me', authenticate, authController.me);
router.put('/profile', authenticate, authController.updateProfile);

module.exports = router;
