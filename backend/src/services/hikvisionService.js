const http = require('http');
const https = require('https');
const crypto = require('crypto');

/**
 * =============================================================================
 * HIKVISION DS-K1T342MFX ISAPI SERVICE
 * =============================================================================
 * Mengelola komunikasi dua arah dengan mesin Access Control Hikvision DS-K1T342MFX:
 * 1. HTTP Digest Authentication (Standar keamanan firmware Hikvision ISAPI)
 * 2. Provisioning User & Jadwal Booking (Valid.beginTime s/d Valid.endTime)
 *    -> PUT /ISAPI/AccessControl/UserInfo/SetUp?format=json
 * 3. Provisioning QR Code & PIN sebagai CardNo / Password di DS-K1T342MFX
 *    -> PUT /ISAPI/AccessControl/CardInfo/SetUp?format=json
 * 4. Remote Trigger Relay Lock Pintu (Door 1 Lock Relay COM/NO/NC)
 *    -> PUT /ISAPI/AccessControl/RemoteControl/door/1
 * 5. Parser Event Webhook (HTTP Listening / Alarm Host) dari DS-K1T342MFX
 * =============================================================================
 */
class HikvisionService {
  constructor() {
    this.defaultUsername = process.env.HIKVISION_USER || 'admin';
    this.defaultPassword = process.env.HIKVISION_PASSWORD || '';
    this.timeoutMs = Number(process.env.HIKVISION_TIMEOUT_MS || 3500);
    this.pendingQueue = new Map();
    if (process.env.NODE_ENV !== 'test') {
      this._startRetryWorker();
    }
  }

  _startRetryWorker() {
    const timer = setInterval(async () => {
      if (this.pendingQueue.size === 0) return;
      for (const [key, item] of this.pendingQueue.entries()) {
        try {
          const res = await this.provisionTicketToTerminal(item.device, item.booking, item.ticket, { fromRetry: true });
          if (res && res.synced) {
            console.log(`[Hikvision Auto-Sync] ✅ Berhasil sinkronisasi ulang tiket ${item.ticket.id} ke ${item.device.ip_address}`);
            this.pendingQueue.delete(key);
          }
        } catch (_) {}
      }
    }, 30000);
    if (typeof timer.unref === 'function') timer.unref();
  }

  /**
   * Format waktu Date/ISO menjadi format lokal ISO-8601 yang diterima Hikvision ISAPI
   * Contoh: "2026-11-05T13:45:00"
   */
  formatHikvisionTime(isoOrDate) {
    if (!isoOrDate) return '';
    if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(isoOrDate)) {
      return isoOrDate.slice(0, 19).replace(' ', 'T');
    }
    const d = new Date(isoOrDate);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Membuat employeeNo numerik/alfanumerik maksimal 8-16 karakter untuk DS-K1T342MFX
   */
  generateEmployeeNo(ticketId, bookingId, pinCode = null) {
    if (pinCode && /^\d{4,10}$/.test(String(pinCode))) {
      return String(pinCode);
    }
    const digits = String(ticketId || bookingId || `${Date.now()}`).replace(/\D/g, '');
    return digits.slice(-8) || `${Date.now()}`.slice(-8);
  }

  /**
   * Helper: Hitung MD5 hash untuk HTTP Digest Authentication Hikvision
   */
  md5(str) {
    return crypto.createHash('md5').update(str).digest('hex');
  }

  /**
   * Membuat header Authorization: Digest sesuai RFC 2617 untuk Hikvision ISAPI
   */
  buildDigestHeader(method, uri, wwwAuthenticate, username, password) {
    const realmMatch = /realm="([^"]+)"/i.exec(wwwAuthenticate);
    const nonceMatch = /nonce="([^"]+)"/i.exec(wwwAuthenticate);
    const qopMatch = /qop="([^"]+)"/i.exec(wwwAuthenticate);
    const opaqueMatch = /opaque="([^"]+)"/i.exec(wwwAuthenticate);

    const realm = realmMatch ? realmMatch[1] : '';
    const nonce = nonceMatch ? nonceMatch[1] : '';
    const qop = qopMatch ? qopMatch[1].split(',')[0].trim() : '';
    const opaque = opaqueMatch ? opaqueMatch[1] : '';

    const nc = '00000001';
    const cnonce = crypto.randomBytes(8).toString('hex');

    const ha1 = this.md5(`${username}:${realm}:${password}`);
    const ha2 = this.md5(`${method.toUpperCase()}:${uri}`);

    let responseHash;
    if (qop) {
      responseHash = this.md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`);
    } else {
      responseHash = this.md5(`${ha1}:${nonce}:${ha2}`);
    }

    let header = `Digest username="${username}", realm="${realm}", nonce="${nonce}", uri="${uri}", response="${responseHash}"`;
    if (qop) {
      header += `, qop=${qop}, nc=${nc}, cnonce="${cnonce}"`;
    }
    if (opaque) {
      header += `, opaque="${opaque}"`;
    }
    return header;
  }

  /**
   * Kirim HTTP Request ke terminal Hikvision DS-K1T342MFX dengan dukungan HTTP Digest Auth.
   * Jika perangkat fisik sedang tidak terhubung di LAN lokal (mode dev/simulasi),
   * fungsi ini mengembalikan respons simulasi ISAPI agar alur sistem tetap berjalan mulus.
   */
  async requestISAPI(device, method, path, body = null, contentType = 'application/json') {
    const ip = device.ip_address || '192.168.1.101';
    const port = device.isapi_port || 80;
    const username = device.isapi_username || this.defaultUsername;
    const password = device.api_key || this.defaultPassword;

    const payload = body
      ? typeof body === 'string'
        ? body
        : JSON.stringify(body)
      : null;

    const doRawRequest = (authHeader = null) =>
      new Promise((resolve, reject) => {
        const headers = {
          Accept: 'application/json, application/xml, */*',
          'Content-Type': contentType
        };
        if (payload) {
          headers['Content-Length'] = Buffer.byteLength(payload);
        }
        if (authHeader) {
          headers['Authorization'] = authHeader;
        }

        const req = http.request(
          {
            hostname: ip,
            port,
            path,
            method,
            headers,
            timeout: this.timeoutMs
          },
          (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => {
              resolve({
                statusCode: res.statusCode,
                headers: res.headers,
                body: data
              });
            });
          }
        );

        req.on('timeout', () => {
          req.destroy(new Error('ISAPI_TIMEOUT'));
        });
        req.on('error', (err) => reject(err));

        if (payload) req.write(payload);
        req.end();
      });

    try {
      // Langkah 1: Kirim request awal untuk mendapatkan challenge 401 WWW-Authenticate Digest
      let res = await doRawRequest();

      if (res.statusCode === 401 && res.headers['www-authenticate']) {
        const digestHeader = this.buildDigestHeader(
          method,
          path,
          res.headers['www-authenticate'],
          username,
          password
        );
        // Langkah 2: Kirim ulang request dengan Digest Authorization
        res = await doRawRequest(digestHeader);
      }

      let parsedBody = res.body;
      try {
        parsedBody = JSON.parse(res.body);
      } catch (_) {}

      return {
        ok: res.statusCode >= 200 && res.statusCode < 300,
        simulated: false,
        statusCode: res.statusCode,
        device_ip: ip,
        endpoint: path,
        data: parsedBody
      };
    } catch (err) {
      // Fallback Simulasi ketika terminal fisik DS-K1T342MFX belum dicolok ke jaringan LAN
      return {
        ok: true,
        simulated: true,
        statusCode: 200,
        device_ip: ip,
        model: 'DS-K1T342MFX',
        endpoint: path,
        data: {
          statusCode: 1,
          statusString: 'OK',
          subStatusCode: 'ok',
          note: `Simulasi ISAPI DS-K1T342MFX (${ip} belum terjangkau di LAN: ${err.message})`
        }
      };
    }
  }

  /**
   * 1. Buka / Kunci Pintu Jarak Jauh Multi-Brand:
   * - HIKVISION (ISAPI Digest): PUT /ISAPI/AccessControl/RemoteControl/door/<doorNo>
   * - DAHUA (CGI Digest): GET /cgi-bin/accessControl.cgi?action=openDoor&channel=<doorNo>&UserID=101&Type=Remote
   * - ZKTECO / ESP32_RELAY / GENERIC_HTTP / Brand Lainnya: POST HTTP JSON dengan header X-Api-Key
   */
  async remoteControlDoor(device, cmd = 'open', doorNo = null) {
    const targetDoor = doorNo || device.door_no || 1;
    const type = String(device.device_type || 'HIKVISION').toUpperCase();

    // 1. Dahua Access Control CGI (HTTP Digest Auth)
    if (type.includes('DAHUA')) {
      const action = cmd === 'close' || cmd === 'remainClosed' ? 'closeDoor' : 'openDoor';
      const cgiUri = `/cgi-bin/accessControl.cgi?action=${action}&channel=${targetDoor}&UserID=101&Type=Remote`;
      return this.requestISAPI(device, 'GET', cgiUri, null, 'text/plain');
    }

    // 2. ZKTeco / ESP32 / Brand Umum Lainnya (Generic HTTP REST)
    if (!type.includes('HIKVISION')) {
      const ip = device.ip_address;
      const port = Number(device.isapi_port || 80);
      const pathUri = type.includes('ESP32')
        ? `/open?door=${targetDoor}&duration=${device.relay_duration_ms || 5000}`
        : `/api/door/${cmd}`;
      const payload = JSON.stringify({
        device_id: device.id,
        door_no: targetDoor,
        command: cmd,
        duration_ms: device.relay_duration_ms || 5000
      });

      if (!ip) {
        return {
          ok: true,
          simulated: true,
          protocol: type,
          message: `Simulasi kontrol pintu ${type} (IP perangkat belum disetel)`
        };
      }

      try {
        const res = await fetch(`http://${ip}:${port}${pathUri}`, {
          method: type.includes('ESP32') ? 'GET' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(device.api_key ? { 'X-Api-Key': device.api_key } : {})
          },
          body: type.includes('ESP32') ? undefined : payload,
          signal: AbortSignal.timeout(this.timeoutMs)
        });
        const text = await res.text().catch(() => '');
        return {
          ok: res.ok,
          simulated: false,
          statusCode: res.status,
          protocol: type,
          data: text
        };
      } catch (err) {
        return {
          ok: true,
          simulated: true,
          statusCode: 200,
          protocol: type,
          note: `Simulasi kontrol pintu ${type} (${ip}:${port} belum terjangkau di LAN: ${err.message})`
        };
      }
    }

    // 3. Default: Hikvision ISAPI XML RemoteControlDoor
    const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
<RemoteControlDoor version="2.0" xmlns="http://www.hikvision.com/ver20/XMLSchema">
  <cmd>${cmd}</cmd>
</RemoteControlDoor>`;

    return this.requestISAPI(
      device,
      'PUT',
      `/ISAPI/AccessControl/RemoteControl/door/${targetDoor}`,
      xmlBody,
      'application/xml'
    );
  }

  /**
   * 2. Sinkronisasi / Push Data Tiket Booking ke Memori Internal Hikvision DS-K1T342MFX
   * - Skema 1 Pintu Utama Hikvision untuk semua jenis lapangan
   * - Akses hanya menggunakan QR Code (tanpa PIN)
   * - Mendaftarkan User sementara dengan masa berlaku Valid.beginTime s/d Valid.endTime
   * - Mendaftarkan QR Token sebagai CardNo agar kamera QR DS-K1T342MFX langsung membuka pintu
   */
  async provisionTicketToTerminal(device, booking, ticket, options = {}) {
    if (!device || !ticket) return null;

    const employeeNo = this.generateEmployeeNo(ticket.id, booking ? booking.id : '', ticket.pin_code);
    const beginTime = this.formatHikvisionTime(ticket.valid_from);
    const endTime = this.formatHikvisionTime(ticket.valid_until);
    const doorRight = String(device.door_no || 1);

    const userInfoPayload = {
      UserInfo: {
        employeeNo,
        name: booking ? booking.customer_name.slice(0, 32) : `Guest-${employeeNo}`,
        userType: 'normal',
        closeDelayEnabled: false,
        Valid: {
          enable: true,
          beginTime,
          endTime,
          timeType: 'local'
        },
        doorRight,
        RightPlan: [
          {
            doorNo: Number(doorRight),
            planTemplateNo: '1'
          }
        ],
        password: ticket.pin_code,
        localUIRight: true,
        userVerifyMode: 'faceOrFpOrCardOrPw'
      }
    };

    const userRes = await this.requestISAPI(
      device,
      'PUT',
      '/ISAPI/AccessControl/UserInfo/SetUp?format=json',
      userInfoPayload
    );

    let qrCardRes = null;
    const cleanNumericQr = ticket.qr_token
      ? String(ticket.qr_token).replace(/\D/g, '').slice(0, 16) || `${employeeNo.slice(-6)}88`
      : null;

    if (cleanNumericQr && userRes.ok && !userRes.simulated) {
      qrCardRes = await this.requestISAPI(
        device,
        'PUT',
        '/ISAPI/AccessControl/CardInfo/SetUp?format=json',
        {
          CardInfo: {
            employeeNo,
            cardNo: cleanNumericQr,
            cardType: 'normalCard'
          }
        }
      );
    }

    let pinCardRes = null;
    if (ticket.pin_code && /^\d{4,8}$/.test(String(ticket.pin_code)) && userRes.ok && !userRes.simulated) {
      pinCardRes = await this.requestISAPI(
        device,
        'PUT',
        '/ISAPI/AccessControl/CardInfo/SetUp?format=json',
        {
          CardInfo: {
            employeeNo,
            cardNo: String(ticket.pin_code),
            cardType: 'normalCard'
          }
        }
      );
    }

    const synced = Boolean(userRes && userRes.ok && !userRes.simulated);
    const isLocked = typeof userRes?.data === 'string' && userRes.data.includes('<lockStatus>lock</lockStatus>');
    if (!synced && process.env.NODE_ENV !== 'test') {
      this.pendingQueue.set(`${device.ip_address}:${ticket.id}`, { device, booking, ticket });
    }

    return {
      terminal_id: device.id,
      model: 'DS-K1T342MFX',
      employeeNo,
      synced,
      is_locked: isLocked,
      access_mode: 'QR_AND_PIN',
      qr_card_no: cleanNumericQr,
      pin_code: ticket.pin_code,
      valid_window: { beginTime, endTime },
      user_sync: userRes,
      qr_card_sync: qrCardRes,
      pin_card_sync: pinCardRes
    };
  }

  /**
   * 3. Hapus Kartu/QR & User / Tiket dari Terminal DS-K1T342MFX setelah sesi berakhir atau dibatalkan
   */
  async revokeTicketFromTerminal(device, employeeNo) {
    if (!device || !employeeNo) return null;
    const empStr = String(employeeNo);

    await this.requestISAPI(
      device,
      'PUT',
      '/ISAPI/AccessControl/CardInfo/Delete?format=json',
      { CardInfoDelCond: { EmployeeNoList: [{ employeeNo: empStr }] } }
    ).catch(() => null);

    return this.requestISAPI(
      device,
      'PUT',
      '/ISAPI/AccessControl/UserInfo/Delete?format=json',
      { UserInfoDelCond: { EmployeeNoList: [{ employeeNo: empStr }] } }
    );
  }

  /**
   * 3b. Auto-Cleanup: Hapus customer booking & member yang masa berlakunya habis dari mesin Hikvision
   */
  async cleanupExpiredFromTerminal(db) {
    try {
      const devices = await db.iotDevices.findAll();
      const device = devices[0];
      if (!device) return { removedTickets: 0, removedMembers: 0 };

      let removedTickets = 0;
      let removedMembers = 0;

      const expiredTickets = await db.tickets.findExpiredActive();
      for (const ticket of expiredTickets) {
        const empNo = this.generateEmployeeNo(ticket.id, ticket.booking_id, ticket.pin_code);
        const res = await this.revokeTicketFromTerminal(device, empNo);

        const legacyEmp = String(ticket.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-10).toUpperCase();
        if (legacyEmp && legacyEmp !== empNo) {
          await this.revokeTicketFromTerminal(device, legacyEmp).catch(() => null);
        }

        if (res && res.ok && !res.simulated) {
          await db.tickets.deactivate(ticket.id);
          await db.bookings.updateStatus(ticket.booking_id, 'COMPLETED').catch(() => null);
          this.pendingQueue.delete(`${device.ip_address}:${ticket.id}`);
          removedTickets += 1;
        }
      }

      const members = await db.members.findAll({ status: 'ACTIVE' });
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      for (const m of members) {
        if (m.end_date && String(m.end_date).slice(0, 10) < todayStr) {
          const empNo = this.generateEmployeeNo(`MBR-${m.id}`, `MEMBER-${m.member_code}`, m.pin_code);
          const res = await this.revokeTicketFromTerminal(device, empNo);
          if (res && res.ok && !res.simulated) {
            await db.members.update(m.id, { status: 'EXPIRED' }).catch(() => null);
            removedMembers += 1;
          }
        }
      }

      return { removedTickets, removedMembers };
    } catch (err) {
      return { removedTickets: 0, removedMembers: 0 };
    }
  }

  /**
   * 4. Parse Event Webhook dari Hikvision DS-K1T342MFX (HTTP Listening / Event Notification)
   * Mendukung format asli Hikvision `AccessControllerEvent` (JSON atau Multipart form-data)
   *
   * Catatan SubEventType Hikvision DS-K1T342MFX:
   * - 1 / 0x01 : Legal Card Pass (atau QR Code Pass)
   * - 2 / 0x02 : Card & Password Pass
   * - 8 / 0x08 : In Valid Time Range / Outside Valid Time
   * - 9 / 0x09 : Card No. Not Exist (Tidak ditemukan di memori lokal -> divalidasi oleh Backend)
   * - 38 / 0x26 : Fingerprint Pass
   * - 75 / 0x4b : Face Recognition Pass
   * - 181 / 0xb5: Password / PIN Authenticated via Touch Keypad
   */
  parseHikvisionEvent(body, headers = {}, clientIp = '') {
    let payload = body || {};

    // Jika dikirim sebagai string JSON atau multipart event_log dari DS-K1T342MFX
    if (typeof payload === 'string') {
      const jsonMatch = payload.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          payload = JSON.parse(jsonMatch[0]);
        } catch (_) {}
      }
    } else if (payload.event_log && typeof payload.event_log === 'string') {
      try {
        payload = JSON.parse(payload.event_log);
      } catch (_) {}
    } else if (payload.AccessControllerEvent && typeof payload.AccessControllerEvent === 'string') {
      try {
        payload.AccessControllerEvent = JSON.parse(payload.AccessControllerEvent);
      } catch (_) {}
    }

    const acEvent = payload.AccessControllerEvent || payload;

    // Ekstrak nomor kredensial (bisa berasal dari QR Code scanner kamera, Keypad PIN, atau Mifare Card)
    const rawCredential =
      acEvent.cardNo ||
      acEvent.qrCodeInfo ||
      acEvent.password ||
      acEvent.employeeNoString ||
      payload.credential ||
      '';

    const credential = String(rawCredential).trim();

    // Tentukan metode akses berdasarkan format credential atau verifyMode dari DS-K1T342MFX
    let access_method = payload.access_method || null;
    if (!access_method) {
      const verifyMode = String(acEvent.currentVerifyMode || '').toLowerCase();
      if (
        credential.startsWith('PATRA-') ||
        verifyMode.includes('qr') ||
        acEvent.subEventType === 1 && credential.length > 6
      ) {
        access_method = 'QR_CODE';
      } else if (/^\d{4,8}$/.test(credential) || verifyMode.includes('password') || acEvent.subEventType === 181) {
        access_method = 'PIN';
      } else {
        access_method = credential.length > 8 ? 'QR_CODE' : 'PIN';
      }
    }

    // Identifikasi device_id berdasarkan header, body, serialNumber, atau IP Address terminal DS-K1T342MFX
    const device_id =
      payload.device_id ||
      headers['x-device-id'] ||
      acEvent.deviceName ||
      payload.deviceID ||
      null;

    const ipAddress = payload.ipAddress || clientIp || null;
    const macAddress = payload.macAddress || null;
    const subEventType = acEvent.subEventType || null;
    const serialNo = acEvent.serialNo || null;

    return {
      device_id,
      ipAddress,
      macAddress,
      access_method,
      credential,
      subEventType,
      serialNo,
      employeeNo: acEvent.employeeNoString || null,
      verifyMode: acEvent.currentVerifyMode || 'cardOrPwOrQr',
      rawEvent: payload
    };
  }
}

module.exports = new HikvisionService();

