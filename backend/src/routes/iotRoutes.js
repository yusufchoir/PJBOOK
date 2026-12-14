const express = require('express');
const router = express.Router();
const iotController = require('../controllers/iotController');
const { authenticate, optionalAuthenticate, requireRole } = require('../middleware/auth');
const { verifyHikvisionWebhook } = require('../middleware/webhookAuth');
const { ROLES } = require('../config/constants');

// Bind controller methods
const validateAccess = iotController.validateAccess.bind(iotController);
const hikvisionEventWebhook = iotController.hikvisionEventWebhook.bind(iotController);
const remoteControlDoor = iotController.remoteControlDoor.bind(iotController);
const syncTicketToTerminal = iotController.syncTicketToTerminal.bind(iotController);
const getDevices = iotController.getDevices.bind(iotController);
const checkDevicesStatus = iotController.checkDevicesStatus.bind(iotController);

// 1. Validasi akses pintu (QR Code / PIN) - wajib device_key untuk non-staff
router.post('/access/validate', optionalAuthenticate, validateAccess);

// 2. Endpoint Native HTTP Listening / Alarm Host Hikvision DS-K1T342MFX (terverifikasi)
router.post('/hikvision/event', verifyHikvisionWebhook, hikvisionEventWebhook);

// 3. Remote Open / Close Door via ISAPI (Admin & Super Admin)
router.post('/hikvision/remote-door', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), remoteControlDoor);

// 4. Provision / Sync User, QR CardNo & PIN ke Terminal Hikvision (Admin & Super Admin)
router.post('/hikvision/sync-ticket', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), syncTicketToTerminal);

// 5. Heartbeat ping dari terminal (wajib device_key atau staff auth)
router.post('/heartbeat', optionalAuthenticate, iotController.heartbeat);

// 6. CRUD & Cek Status Online/Offline terminal Access Door (Admin & Super Admin)
router.get('/devices', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), getDevices);
router.post('/devices/check-status', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), checkDevicesStatus);
router.post('/devices', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), iotController.createDevice);
router.put('/devices/:id', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), iotController.updateDevice);
router.delete('/devices/:id', authenticate, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), iotController.deleteDevice);

// 7. Live audit logs (Super Admin only untuk live gate monitoring)
router.get('/logs', authenticate, requireRole(ROLES.SUPER_ADMIN), iotController.getLogs);

module.exports = router;
