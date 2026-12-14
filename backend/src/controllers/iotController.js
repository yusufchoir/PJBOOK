const iotService = require('../services/iotService');
const hikvisionService = require('../services/hikvisionService');
const db = require('../db');
const { ROLES } = require('../config/constants');
const { verifyHikvisionWebhook, timingSafeEqualStr } = require('../middleware/webhookAuth');

class IoTController {
  /**
   * 1. Endpoint Middleware IoT: Validasi Akses Pintu (QR Code / PIN)
   * Mendukung request dari Staff Simulator (JWT) maupun dari Terminal Fisik (device_key)
   */
  async validateAccess(req, res, next) {
    try {
      // Jika payload berasal dari format native AccessControllerEvent Hikvision DS-K1T342MFX
      if (req.body && (req.body.AccessControllerEvent || req.body.event_log || req.body.eventType === 'AccessControllerEvent')) {
        return verifyHikvisionWebhook(req, res, (err) => {
          if (err) return next(err);
          return this.hikvisionEventWebhook(req, res, next);
        });
      }

      const isStaff = Boolean(req.user && [ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role));
      const device_id = req.body.device_id || req.headers['x-device-id'];
      const device_key = req.body.device_key || req.headers['x-device-key'];
      const ip_address = req.body.ip_address || req.ip;
      const { access_method, credential, bypass_time_window } = req.body;

      if ((!device_id && !ip_address) || !access_method || !credential) {
        return res.status(400).json({
          status: 'DENIED',
          relay_trigger: false,
          open_duration_ms: 0,
          message: 'device_id, access_method (QR_CODE / PIN), dan credential wajib dikirimkan.'
        });
      }

      const result = await iotService.validateAccess({
        device_id,
        ip_address,
        device_key,
        access_method,
        credential,
        require_device_key: !isStaff,
        bypass_time_window: isStaff ? Boolean(bypass_time_window) : false
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  /**
   * 2. Endpoint Native HTTP Listening / Alarm Host untuk Hikvision DS-K1T342MFX
   * Dikonfigurasi pada Web GUI DS-K1T342MFX:
   * Network -> Advanced Settings -> HTTP Listening -> URL: /api/iot/hikvision/event
   */
  async hikvisionEventWebhook(req, res, next) {
    try {
      const clientIp = (req.ip || req.connection?.remoteAddress || '').replace('::ffff:', '');
      const parsed = hikvisionService.parseHikvisionEvent(req.body, req.headers, clientIp);

      // Abaikan heartbeat/status event dari DS-K1T342MFX yang tidak membawa kredensial kartu/QR/PIN
      if (!parsed.credential) {
        if (parsed.device_id || parsed.ipAddress) {
          const dev = parsed.device_id
            ? await db.iotDevices.findById(parsed.device_id)
            : await db.iotDevices.findByIp(parsed.ipAddress);
          if (dev) {
            await db.iotDevices.updateHeartbeat(dev.id, parsed.ipAddress);
          }
        }
        return res.status(200).json({
          statusCode: 1,
          statusString: 'OK',
          subStatusCode: 'ok',
          message: 'Hikvision DS-K1T342MFX heartbeat/status event acknowledged'
        });
      }

      const result = await iotService.validateAccess({
        device_id: parsed.device_id,
        ip_address: parsed.ipAddress,
        device_key: req.headers['x-device-key'],
        access_method: parsed.access_method,
        credential: parsed.credential,
        require_device_key: false
      });

      res.status(200).json({
        statusCode: 1,
        statusString: 'OK',
        subStatusCode: 'ok',
        hikvision_terminal: 'DS-K1T342MFX',
        ...result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 3. Remote Open / Close Door via ISAPI pada Hikvision DS-K1T342MFX
   * PUT /ISAPI/AccessControl/RemoteControl/door/1
   */
  async remoteControlDoor(req, res, next) {
    try {
      const { device_id, command = 'open' } = req.body;
      const device = await db.iotDevices.findById(device_id);
      if (!device) {
        return res.status(404).json({ success: false, message: 'Terminal Hikvision DS-K1T342MFX tidak ditemukan.' });
      }

      const isapiRes = await hikvisionService.remoteControlDoor(device, command);
      const court = await db.courts.findById(device.court_id);

      await db.iotLogs.create({
        device_id: device.id,
        booking_id: null,
        ticket_id: null,
        access_method: 'MANUAL_OVERRIDE',
        credential_used: `ISAPI_REMOTE_${command.toUpperCase()}`,
        status: 'GRANTED',
        denial_reason: null,
        relay_triggered: command === 'open' || command === 'alwaysOpen',
        customer_name: req.user ? `Admin (${req.user.name})` : 'Remote Operator',
        court_name: court ? court.name : device.name
      });

      res.json({
        success: true,
        message: `Perintah Remote Door '${command}' berhasil dikirim ke ${device.name} (${device.device_type || 'HIKVISION'} - ${device.ip_address || 'LAN'}).`,
        device_id: device.id,
        device_type: device.device_type || 'HIKVISION_DS-K1T342MFX',
        model: device.model || 'DS-K1T342MFX',
        open_duration_ms: device.relay_duration_ms || 5000,
        isapi_response: isapiRes
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * 4. Sinkronisasi Manual Tiket Booking ke Memori Hikvision DS-K1T342MFX via ISAPI
   */
  async syncTicketToTerminal(req, res, next) {
    try {
      const { booking_id } = req.body;
      const booking = await db.bookings.findById(booking_id);
      if (!booking || !booking.ticket) {
        return res.status(404).json({ success: false, message: 'Booking atau tiket akses tidak ditemukan.' });
      }

      const device = await db.iotDevices.findByCourtId(booking.court_id);
      if (!device) {
        return res.status(404).json({ success: false, message: 'Terminal Hikvision DS-K1T342MFX untuk lapangan ini tidak ditemukan.' });
      }

      const syncResult = await hikvisionService.provisionTicketToTerminal(device, booking, booking.ticket);
      res.json({
        success: true,
        message: `Tiket ${booking.ticket.id} berhasil disinkronkan ke terminal Hikvision DS-K1T342MFX (${device.ip_address}).`,
        data: syncResult
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Ambil Log Audit Akses IoT Real-time (Super Admin)
   */
  async getLogs(req, res, next) {
    try {
      const limit = parseInt(req.query.limit || '100', 10);
      const logs = await db.iotLogs.findAll(limit);
      res.json({ success: true, count: logs.length, data: logs });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Ambil Daftar Perangkat Mesin IoT Access Door (tanpa ekspos api_key)
   */
  async getDevices(req, res, next) {
    try {
      const devices = await db.iotDevices.findAll();
      const safeDevices = devices.map(({ api_key, ...safe }) => safe);
      res.json({ success: true, count: safeDevices.length, data: safeDevices });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Tambah Perangkat Access Door Baru (Hikvision, Dahua, ZKTeco, ESP32, Generic HTTP)
   */
  async createDevice(req, res, next) {
    try {
      const {
        id,
        name,
        location,
        court_id,
        device_type = 'HIKVISION',
        model,
        ip_address,
        isapi_port = 80,
        isapi_username = 'admin',
        api_key,
        door_no = 1,
        relay_duration_ms = 5000
      } = req.body;

      if (!name || !ip_address) {
        return res.status(400).json({
          success: false,
          message: 'Nama perangkat dan IP Address / Host wajib diisi.'
        });
      }

      if (id) {
        const existing = await db.iotDevices.findById(String(id).trim().toUpperCase());
        if (existing) {
          return res.status(409).json({
            success: false,
            message: `ID perangkat '${id}' sudah terdaftar.`
          });
        }
      }

      const created = await db.iotDevices.create({
        id,
        name,
        location,
        court_id,
        device_type,
        model,
        ip_address,
        isapi_port,
        isapi_username,
        api_key,
        door_no,
        relay_duration_ms
      });

      const { api_key: _hidden, ...safeDevice } = created || {};
      res.status(201).json({
        success: true,
        message: `Perangkat access door '${safeDevice.name}' berhasil ditambahkan.`,
        data: safeDevice
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Perbarui Perangkat Access Door
   */
  async updateDevice(req, res, next) {
    try {
      const { id } = req.params;
      const updated = await db.iotDevices.update(id, req.body);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Perangkat access door tidak ditemukan.' });
      }
      const { api_key: _hidden, ...safeDevice } = updated;
      res.json({
        success: true,
        message: `Perangkat '${safeDevice.name}' berhasil diperbarui.`,
        data: safeDevice
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Hapus Perangkat Access Door
   */
  async deleteDevice(req, res, next) {
    try {
      const { id } = req.params;
      const deleted = await db.iotDevices.delete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Perangkat access door tidak ditemukan.' });
      }
      res.json({ success: true, message: `Perangkat '${id}' berhasil dihapus.` });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Heartbeat Ping dari Hardware Hikvision DS-K1T342MFX
   */
  async heartbeat(req, res, next) {
    try {
      const device_id = req.body.device_id || req.headers['x-device-id'];
      const device_key = req.body.device_key || req.headers['x-device-key'];

      if (!device_id) {
        return res.status(400).json({ success: false, message: 'device_id wajib dikirimkan.' });
      }

      const existingDevice = await db.iotDevices.findById(device_id);
      if (!existingDevice) {
        return res.status(404).json({ success: false, message: 'Terminal IoT tidak ditemukan.' });
      }

      const isStaff = Boolean(req.user && [ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role));
      const keyMatches = Boolean(
        existingDevice.api_key &&
        device_key &&
        timingSafeEqualStr(String(device_key).trim(), String(existingDevice.api_key))
      );

      if (!isStaff && !keyMatches) {
        return res.status(401).json({ success: false, message: 'Otorisasi device_key tidak valid.' });
      }

      const ip = req.ip || req.connection?.remoteAddress;
      const updated = await db.iotDevices.updateHeartbeat(device_id, ip);
      const { api_key, ...safeDevice } = updated || {};
      res.json({ success: true, message: 'Heartbeat Hikvision DS-K1T342MFX diterima', device: safeDevice });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new IoTController();
