const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getInitialData } = require('./mockSeed');
const { isMemoryFallbackAllowed } = require('../config/constants');

let mysqlPool = null;
let isMysqlConnected = false;
let dbWarning = process.env.DB_TYPE === 'memory'
  ? 'Berjalan dalam mode in-memory (DB_TYPE=memory). Data tidak disimpan permanen.'
  : null;
let initPromise = null;

function getDbConfig() {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'patrabooking'
  };
}

function toMysqlDateTime(val) {
  if (!val) return null;
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) {
    return String(val).slice(0, 19).replace('T', ' ');
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function ensureSchemaInitialized(cfg, conn) {
  const [tables] = await conn.query("SHOW TABLES LIKE 'users'");
  if (Array.isArray(tables) && tables.length > 0) {
    // Pastikan kolom reminder_15m_sent tersedia pada tabel bookings
    const [cols] = await conn.query("SHOW COLUMNS FROM bookings LIKE 'reminder_15m_sent'").catch(() => [[]]);
    if (!Array.isArray(cols) || cols.length === 0) {
      await conn.query("ALTER TABLE bookings ADD COLUMN reminder_15m_sent TINYINT(1) NOT NULL DEFAULT 0").catch(() => {});
    }
    // Pastikan kolom address tersedia pada tabel users
    const [addrCols] = await conn.query("SHOW COLUMNS FROM users LIKE 'address'").catch(() => [[]]);
    if (!Array.isArray(addrCols) || addrCols.length === 0) {
      await conn.query("ALTER TABLE users ADD COLUMN address TEXT NULL").catch(() => {});
    }
    return;
  }

  const schemaPath = path.join(__dirname, '../../../database/patrabooking_phpmyadmin.sql');
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`File skema SQL tidak ditemukan di ${schemaPath}`);
  }

  console.log('[DB] Database masih kosong, menjalankan inisialisasi skema & seed awal...');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const initConn = await mysql.createConnection({
    ...cfg,
    multipleStatements: true,
    connectTimeout: 10000
  });
  try {
    await initConn.query(sql);
    console.log('[DB] ✅ Inisialisasi skema & seed awal berhasil.');
  } finally {
    await initConn.end().catch(() => {});
  }
}

async function initDb() {
  if (process.env.DB_TYPE === 'memory') {
    isMysqlConnected = false;
    dbWarning = 'Berjalan dalam mode in-memory (DB_TYPE=memory). Data tidak disimpan permanen.';
    return db.getStatus();
  }

  if (initPromise) return initPromise;

  initPromise = (async () => {
    const cfg = getDbConfig();
    const maxRetries = Math.max(1, Number(process.env.DB_CONNECT_RETRIES || 5));
    const retryDelayMs = Math.max(0, Number(process.env.DB_RETRY_DELAY_MS || 2000));
    let lastError = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        mysqlPool = mysql.createPool({
          ...cfg,
          waitForConnections: true,
          connectionLimit: 10,
          queueLimit: 0,
          connectTimeout: 5000,
          decimalNumbers: true,
          dateStrings: true
        });

        const conn = await mysqlPool.getConnection();
        try {
          await ensureSchemaInitialized(cfg, conn);
        } finally {
          conn.release();
        }
        isMysqlConnected = true;
        dbWarning = null;
        console.log(`[DB] ✅ MySQL connected successfully to '${cfg.database}' on ${cfg.host}:${cfg.port}`);
        return db.getStatus();
      } catch (err) {
        lastError = err;
        isMysqlConnected = false;
        if (mysqlPool) {
          await mysqlPool.end().catch(() => {});
          mysqlPool = null;
        }
        if (attempt < maxRetries) {
          console.log(`[DB] Menunggu MySQL siap (${attempt}/${maxRetries}): ${err.message}`);
          await new Promise((r) => setTimeout(r, retryDelayMs));
        }
      }
    }

    if (!isMemoryFallbackAllowed()) {
      initPromise = null;
      throw new Error(
        `Gagal koneksi ke MySQL (${lastError?.message || 'unknown error'}). Fallback in-memory dinonaktifkan (set ALLOW_MEMORY_FALLBACK=true jika ingin tetap berjalan tanpa DB).`
      );
    }

    dbWarning = `MySQL tidak tersambung (${lastError?.message || 'unknown error'}). Aplikasi berjalan dalam mode in-memory fallback — data akan hilang saat restart.`;
    console.warn(`\n[DB] ⚠️ PERINGATAN: ${dbWarning}\n`);
    return db.getStatus();
  })();

  return initPromise;
}

async function closeDb() {
  if (mysqlPool) {
    await mysqlPool.end().catch(() => {});
    mysqlPool = null;
  }
  isMysqlConnected = false;
  initPromise = null;
}

// In-Memory store initialized with seed data
const store = getInitialData();

// Helper aman format tanggal lokal YYYY-MM-DD
const formatBDate = (d) => {
  if (!d) return '';
  if (typeof d === 'string') return d.slice(0, 10);
  if (d instanceof Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return String(d).slice(0, 10);
};

// Repository pattern implementations
const db = {
  init: initDb,
  close: closeDb,

  isMysql() {
    return isMysqlConnected;
  },

  getStatus() {
    return {
      mode: isMysqlConnected ? 'mysql' : 'memory',
      connected: isMysqlConnected,
      warning: dbWarning
    };
  },

  getPool() {
    return mysqlPool;
  },

  // USERS REPO
  users: {
    async findByEmail(email) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0] || null;
      }
      return store.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM users WHERE id = ?', [id]);
        return rows[0] || null;
      }
      return store.users.find(u => u.id === Number(id)) || null;
    },

    async findAll() {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT id, name, email, role, phone, address, is_active, created_at FROM users ORDER BY id ASC');
        return rows;
      }
      return store.users.map(({ password_hash, ...u }) => u);
    },

    async create(userData) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query(
          'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)',
          [userData.name, userData.email, userData.password_hash, userData.role, userData.phone || null]
        );
        const [rows] = await mysqlPool.query('SELECT * FROM users WHERE id = ?', [res.insertId]);
        return rows[0];
      }
      const newUser = {
        id: store.users.length ? Math.max(...store.users.map(u => u.id)) + 1 : 1,
        ...userData,
        is_active: true,
        created_at: new Date().toISOString()
      };
      store.users.push(newUser);
      return newUser;
    },

    async update(id, data) {
      if (isMysqlConnected) {
        const fields = [];
        const values = [];
        for (const [k, v] of Object.entries(data)) {
          fields.push(`\`${k}\` = ?`);
          values.push(v);
        }
        values.push(id);
        await mysqlPool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await mysqlPool.query('SELECT * FROM users WHERE id = ?', [id]);
        return rows[0] || null;
      }
      const target = store.users.find(u => u.id === Number(id));
      if (!target) return null;
      Object.assign(target, data);
      return target;
    },

    async delete(id) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query('DELETE FROM users WHERE id = ?', [id]);
        return res.affectedRows > 0;
      }
      const idx = store.users.findIndex(u => u.id === Number(id));
      if (idx !== -1) {
        store.users.splice(idx, 1);
        return true;
      }
      return false;
    }
  },

  // COURTS REPO
  courts: {
    _normalize(row) {
      if (!row) return null;
      let parsedImages = [];
      if (Array.isArray(row.images)) {
        parsedImages = row.images.filter(Boolean);
      } else if (typeof row.images === 'string' && row.images.trim()) {
        try {
          const arr = JSON.parse(row.images);
          if (Array.isArray(arr)) parsedImages = arr.filter(Boolean);
        } catch (_) {}
      }
      if (parsedImages.length === 0 && row.image_url) {
        parsedImages = [row.image_url];
      }
      return {
        ...row,
        images: parsedImages,
        image_url: parsedImages[0] || row.image_url || ''
      };
    },

    async findAll(category) {
      if (isMysqlConnected) {
        let sql = 'SELECT * FROM courts';
        const params = [];
        if (category && category !== 'All') {
          sql += ' WHERE category = ?';
          params.push(category);
        }
        sql += ' ORDER BY id ASC';
        const [rows] = await mysqlPool.query(sql, params);
        return rows.map(r => this._normalize(r));
      }
      let list = store.courts;
      if (category && category !== 'All') {
        list = list.filter(c => c.category.toLowerCase() === category.toLowerCase());
      }
      return list.map(r => this._normalize(r));
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM courts WHERE id = ?', [id]);
        return this._normalize(rows[0] || null);
      }
      return this._normalize(store.courts.find(c => c.id === Number(id)) || null);
    },

    async create(courtData) {
      const imagesArr = Array.isArray(courtData.images)
        ? courtData.images.filter(Boolean)
        : (courtData.image_url ? [courtData.image_url] : []);
      const primaryImg = imagesArr[0] || courtData.image_url || '';

      if (isMysqlConnected) {
        const code = courtData.code || `CRT-${Date.now().toString().slice(-4)}`;
        const [res] = await mysqlPool.query(
          'INSERT INTO courts (code, name, category, hourly_rate, open_time, close_time, iot_device_id, description, image_url, images, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [code, courtData.name, courtData.category, Number(courtData.hourly_rate), courtData.open_time || '07:00:00', courtData.close_time || '23:00:00', courtData.iot_device_id || null, courtData.description || '', primaryImg, JSON.stringify(imagesArr), courtData.status || 'ACTIVE']
        );
        const [rows] = await mysqlPool.query('SELECT * FROM courts WHERE id = ?', [res.insertId]);
        return this._normalize(rows[0]);
      }
      const newCourt = {
        id: store.courts.length ? Math.max(...store.courts.map(c => c.id)) + 1 : 1,
        code: courtData.code || `CRT-${Date.now().toString().slice(-4)}`,
        name: courtData.name,
        category: courtData.category,
        hourly_rate: Number(courtData.hourly_rate),
        open_time: courtData.open_time || '07:00:00',
        close_time: courtData.close_time || '23:00:00',
        iot_device_id: courtData.iot_device_id || null,
        description: courtData.description || '',
        image_url: primaryImg || 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&q=80',
        images: imagesArr,
        status: courtData.status || 'ACTIVE',
        created_at: new Date().toISOString()
      };
      store.courts.push(newCourt);
      return this._normalize(newCourt);
    },

    async update(id, data) {
      const allowed = ['code', 'name', 'category', 'hourly_rate', 'open_time', 'close_time', 'iot_device_id', 'description', 'image_url', 'images', 'status'];
      const cleanData = {};
      for (const k of allowed) {
        if (data[k] !== undefined) cleanData[k] = data[k];
      }
      if (Array.isArray(cleanData.images)) {
        const arr = cleanData.images.filter(Boolean);
        cleanData.image_url = arr[0] || cleanData.image_url || '';
        if (isMysqlConnected) {
          cleanData.images = JSON.stringify(arr);
        } else {
          cleanData.images = arr;
        }
      }

      if (isMysqlConnected) {
        const fields = [];
        const values = [];
        for (const [k, v] of Object.entries(cleanData)) {
          fields.push(`\`${k}\` = ?`);
          values.push(k === 'hourly_rate' ? Number(v) : v);
        }
        if (fields.length > 0) {
          values.push(id);
          await mysqlPool.query(`UPDATE courts SET ${fields.join(', ')} WHERE id = ?`, values);
        }
        const [rows] = await mysqlPool.query('SELECT * FROM courts WHERE id = ?', [id]);
        return this._normalize(rows[0] || null);
      }
      const target = store.courts.find(c => c.id === Number(id));
      if (!target) return null;
      if (cleanData.hourly_rate !== undefined) cleanData.hourly_rate = Number(cleanData.hourly_rate);
      Object.assign(target, cleanData);
      return this._normalize(target);
    },

    async delete(id) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query('DELETE FROM courts WHERE id = ?', [id]);
        return res.affectedRows > 0;
      }
      const idx = store.courts.findIndex(c => c.id === Number(id));
      if (idx !== -1) {
        store.courts.splice(idx, 1);
        return true;
      }
      return false;
    }
  },

  // IOT DEVICES REPO (Hikvision DS-K1T342MFX Access Control Terminals)
  iotDevices: {
    async findAll() {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices ORDER BY id ASC');
        return rows;
      }
      return store.iotDevices;
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE id = ?', [id]);
        return rows[0] || null;
      }
      return store.iotDevices.find(d => d.id === id) || null;
    },

    async findByCourtId(courtId) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE court_id = ?', [courtId]);
        if (rows[0]) return rows[0];
        // Skema 1 Pintu Utama Hikvision untuk semua jenis lapangan
        const [fallbackRows] = await mysqlPool.query('SELECT * FROM iot_devices ORDER BY id ASC LIMIT 1');
        return fallbackRows[0] || null;
      }
      return store.iotDevices.find(d => Number(d.court_id) === Number(courtId)) || store.iotDevices[0] || null;
    },

    async findByIp(ipAddress) {
      if (!ipAddress) return null;
      const cleanIp = String(ipAddress).replace('::ffff:', '').trim();
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE ip_address = ?', [cleanIp]);
        return rows[0] || null;
      }
      return store.iotDevices.find(d => d.ip_address === cleanIp) || null;
    },

    async updateHeartbeat(id, ipAddress) {
      if (isMysqlConnected) {
        await mysqlPool.query('UPDATE iot_devices SET last_heartbeat = NOW(), status = "ONLINE" WHERE id = ?', [id]);
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE id = ?', [id]);
        return rows[0] || null;
      }
      const dev = store.iotDevices.find(d => d.id === id);
      if (dev) {
        dev.last_heartbeat = new Date().toISOString();
        dev.status = 'ONLINE';
        if (ipAddress && ipAddress !== '::1' && ipAddress !== '127.0.0.1' && !String(ipAddress).includes('127.0.0.1')) {
          dev.ip_address = ipAddress;
        }
      }
      return dev;
    },

    async create(data) {
      const brandPrefix = String(data.device_type || 'DOOR')
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase() || 'DOOR';
      const id = (data.id && String(data.id).trim())
        ? String(data.id).trim().toUpperCase()
        : `IOT-${brandPrefix}-${Date.now().toString().slice(-4)}`;

      const record = {
        id,
        name: String(data.name || '').trim(),
        location: String(data.location || 'Pintu Masuk Utama').trim(),
        court_id: data.court_id ? Number(data.court_id) : null,
        device_type: String(data.device_type || 'HIKVISION').trim().toUpperCase(),
        model: String(data.model || 'Standard Access Terminal').trim(),
        api_key: String(data.api_key || `patra_dev_${Date.now().toString(36)}`),
        isapi_username: String(data.isapi_username || 'admin').trim(),
        isapi_port: Number(data.isapi_port) || 80,
        door_no: Number(data.door_no) || 1,
        relay_pin: Number(data.relay_pin) || 1,
        relay_active_low: data.relay_active_low !== undefined ? Boolean(data.relay_active_low) : true,
        relay_duration_ms: Number(data.relay_duration_ms) || 5000,
        status: data.status || 'ONLINE',
        firmware_version: data.firmware_version || '1.0.0',
        ip_address: String(data.ip_address || '').trim() || null
      };

      if (isMysqlConnected) {
        await mysqlPool.query(
          `INSERT INTO iot_devices
           (id, name, location, court_id, device_type, model, api_key, isapi_username, isapi_port, door_no, relay_pin, relay_active_low, relay_duration_ms, status, last_heartbeat, firmware_version, ip_address)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
          [
            record.id, record.name, record.location, record.court_id, record.device_type,
            record.model, record.api_key, record.isapi_username, record.isapi_port,
            record.door_no, record.relay_pin, record.relay_active_low ? 1 : 0,
            record.relay_duration_ms, record.status, record.firmware_version, record.ip_address
          ]
        );
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE id = ?', [record.id]);
        return rows[0];
      }

      const memDevice = {
        ...record,
        last_heartbeat: new Date().toISOString(),
        created_at: new Date().toISOString()
      };
      store.iotDevices.push(memDevice);
      return memDevice;
    },

    async update(id, data) {
      const allowed = [
        'name', 'location', 'court_id', 'device_type', 'model', 'api_key',
        'isapi_username', 'isapi_port', 'door_no', 'relay_pin', 'relay_active_low',
        'relay_duration_ms', 'status', 'firmware_version', 'ip_address'
      ];
      const cleanData = {};
      for (const k of allowed) {
        if (data[k] !== undefined) {
          if (k === 'api_key' && !String(data[k]).trim()) continue;
          if (['isapi_port', 'door_no', 'relay_pin', 'relay_duration_ms'].includes(k)) {
            cleanData[k] = Number(data[k]);
          } else if (k === 'court_id') {
            cleanData[k] = data[k] ? Number(data[k]) : null;
          } else if (k === 'device_type') {
            cleanData[k] = String(data[k]).trim().toUpperCase();
          } else if (k === 'relay_active_low') {
            cleanData[k] = isMysqlConnected ? (data[k] ? 1 : 0) : Boolean(data[k]);
          } else {
            cleanData[k] = data[k];
          }
        }
      }

      if (isMysqlConnected) {
        const fields = [];
        const values = [];
        for (const [k, v] of Object.entries(cleanData)) {
          fields.push(`\`${k}\` = ?`);
          values.push(v);
        }
        if (fields.length > 0) {
          values.push(id);
          await mysqlPool.query(`UPDATE iot_devices SET ${fields.join(', ')} WHERE id = ?`, values);
        }
        const [rows] = await mysqlPool.query('SELECT * FROM iot_devices WHERE id = ?', [id]);
        return rows[0] || null;
      }

      const target = store.iotDevices.find(d => d.id === id);
      if (!target) return null;
      Object.assign(target, cleanData, { updated_at: new Date().toISOString() });
      return target;
    },

    async delete(id) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query('DELETE FROM iot_devices WHERE id = ?', [id]);
        return res.affectedRows > 0;
      }
      const idx = store.iotDevices.findIndex(d => d.id === id);
      if (idx !== -1) {
        store.iotDevices.splice(idx, 1);
        return true;
      }
      return false;
    }
  },

  // Helper format tanggal lokal YYYY-MM-DD
  formatBDate: (d) => {
    if (!d) return '';
    if (typeof d === 'string') return d.slice(0, 10);
    if (d instanceof Date) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return String(d).slice(0, 10);
  },

  // BOOKINGS REPO
  bookings: {
    async findAll({ date, court_id, status } = {}) {
      if (isMysqlConnected) {
        let sql = 'SELECT b.*, c.name as court_name FROM bookings b LEFT JOIN courts c ON b.court_id = c.id WHERE 1=1';
        const params = [];
        if (date) {
          sql += ' AND b.booking_date = ?';
          params.push(date);
        }
        if (court_id) {
          sql += ' AND b.court_id = ?';
          params.push(court_id);
        }
        if (status) {
          sql += ' AND b.status = ?';
          params.push(status);
        }
        sql += ' ORDER BY b.created_at DESC';
        const [rows] = await mysqlPool.query(sql, params);
        const formatBDate = (d) => {
          if (!d) return '';
          if (typeof d === 'string') return d.slice(0, 10);
          if (d instanceof Date) {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
          }
          return String(d).slice(0, 10);
        };
        return rows.map(r => ({
          ...r,
          booking_date: formatBDate(r.booking_date)
        }));
      }
      let list = [...store.bookings];
      if (date) list = list.filter(b => b.booking_date === date);
      if (court_id) list = list.filter(b => Number(b.court_id) === Number(court_id));
      if (status) list = list.filter(b => b.status === status);
      return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [bRows] = await mysqlPool.query('SELECT b.*, c.name as court_name FROM bookings b LEFT JOIN courts c ON b.court_id = c.id WHERE b.id = ?', [id]);
        if (!bRows.length) return null;
        const formatBDate = (d) => {
          if (!d) return '';
          if (typeof d === 'string') return d.slice(0, 10);
          if (d instanceof Date) {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
          }
          return String(d).slice(0, 10);
        };
        const booking = {
          ...bRows[0],
          booking_date: formatBDate(bRows[0].booking_date)
        };
        const [pRows] = await mysqlPool.query('SELECT * FROM payments WHERE booking_id = ?', [id]);
        const [tRows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE booking_id = ?', [id]);
        const [cRows] = await mysqlPool.query('SELECT * FROM courts WHERE id = ?', [booking.court_id]);
        return {
          ...booking,
          payment: pRows[0] || null,
          ticket: tRows[0] || null,
          court: cRows[0] || null
        };
      }
      const booking = store.bookings.find(b => b.id === id);
      if (!booking) return null;
      const payment = store.payments.find(p => p.booking_id === id);
      const ticket = store.tickets.find(t => t.booking_id === id);
      const court = store.courts.find(c => c.id === Number(booking.court_id));
      return { ...booking, payment, ticket, court };
    },

    async checkConflict(court_id, date, startTime, endTime) {
      const s2 = String(startTime).slice(0, 5);
      const rawE2 = String(endTime).slice(0, 5);
      const isNewFullDay = s2 === rawE2;
      const e2 = rawE2 === '00:00' ? '24:00' : rawE2;

      const overlaps = (b) => {
        if (Number(b.duration_hours) >= 24) return true;
        const s1 = String(b.start_time).slice(0, 5);
        const rawE1 = String(b.end_time).slice(0, 5);
        if (s1 === rawE1) return true;
        if (isNewFullDay) return true;
        const e1 = rawE1 === '00:00' ? '24:00' : rawE1;
        return s2 < e1 && e2 > s1;
      };

      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query(
          `SELECT * FROM bookings
           WHERE court_id = ? AND booking_date = ?
           AND status NOT IN ('CANCELLED', 'EXPIRED')`,
          [court_id, date]
        );
        return rows.find(overlaps) || null;
      }
      return store.bookings.find(b => {
        if (Number(b.court_id) !== Number(court_id) || b.booking_date !== date) return false;
        if (b.status === 'CANCELLED' || b.status === 'EXPIRED') return false;
        return overlaps(b);
      }) || null;
    },

    async create(data) {
      if (isMysqlConnected) {
        const id = data.id || `PB-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(100 + Math.random() * 900)}`;
        await mysqlPool.query(
          `INSERT INTO bookings (id, customer_name, customer_phone, customer_email, court_id, booking_date, start_time, end_time, duration_hours, booking_source, total_price, status, created_by_user_id, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id, data.customer_name, data.customer_phone, data.customer_email || null,
            Number(data.court_id), data.booking_date, data.start_time, data.end_time,
            Number(data.duration_hours), data.booking_source || 'ONLINE', Number(data.total_price),
            data.status || 'PENDING', data.created_by_user_id || null, data.notes || null
          ]
        );
        const [rows] = await mysqlPool.query('SELECT b.*, c.name as court_name FROM bookings b LEFT JOIN courts c ON b.court_id = c.id WHERE b.id = ?', [id]);
        return {
          ...rows[0],
          booking_date: formatBDate(rows[0].booking_date)
        };
      }
      const booking = {
        id: data.id || `PB-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(100 + Math.random() * 900)}`,
        customer_name: data.customer_name,
        customer_phone: data.customer_phone,
        customer_email: data.customer_email || '',
        court_id: Number(data.court_id),
        court_name: data.court_name,
        booking_date: data.booking_date,
        start_time: data.start_time,
        end_time: data.end_time,
        duration_hours: Number(data.duration_hours),
        booking_source: data.booking_source || 'ONLINE',
        total_price: Number(data.total_price),
        status: data.status || 'PENDING',
        reminder_15m_sent: 0,
        created_by_user_id: data.created_by_user_id || null,
        created_at: new Date().toISOString()
      };
      store.bookings.unshift(booking);
      return booking;
    },

    async updateStatus(id, status) {
      if (isMysqlConnected) {
        await mysqlPool.query('UPDATE bookings SET status = ?, updated_at = NOW() WHERE id = ?', [status, id]);
        const [rows] = await mysqlPool.query('SELECT b.*, c.name as court_name FROM bookings b LEFT JOIN courts c ON b.court_id = c.id WHERE b.id = ?', [id]);
        return rows[0] ? { ...rows[0], booking_date: formatBDate(rows[0].booking_date) } : null;
      }
      const b = store.bookings.find(item => item.id === id);
      if (b) {
        b.status = status;
        b.updated_at = new Date().toISOString();
      }
      return b;
    },

    async delete(id) {
      if (isMysqlConnected) {
        await mysqlPool.query('DELETE FROM iot_access_logs WHERE booking_id = ?', [id]).catch(() => {});
        await mysqlPool.query('DELETE FROM access_tickets WHERE booking_id = ?', [id]).catch(() => {});
        await mysqlPool.query('DELETE FROM payments WHERE booking_id = ?', [id]).catch(() => {});
        const [res] = await mysqlPool.query('DELETE FROM bookings WHERE id = ?', [id]);
        return res.affectedRows > 0;
      }
      const idx = store.bookings.findIndex(item => item.id === id);
      if (idx === -1) return false;
      store.bookings.splice(idx, 1);
      store.tickets = store.tickets.filter(t => t.booking_id !== id);
      store.payments = store.payments.filter(p => p.booking_id !== id);
      return true;
    },

    async findPending15MinReminders() {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query(
          `SELECT b.*, c.name as court_name
           FROM bookings b
           LEFT JOIN courts c ON b.court_id = c.id
           WHERE b.status = 'CONFIRMED'
             AND (b.reminder_15m_sent = 0 OR b.reminder_15m_sent IS NULL)
             AND b.customer_email IS NOT NULL
             AND b.customer_email != ''`
        );
        return rows.map(r => ({
          ...r,
          booking_date: db.formatBDate(r.booking_date)
        }));
      }
      return store.bookings
        .filter(b => b.status === 'CONFIRMED' && !b.reminder_15m_sent && b.customer_email)
        .map(b => {
          const court = store.courts.find(c => c.id === Number(b.court_id));
          return { ...b, court_name: b.court_name || court?.name || 'Meeting Room' };
        });
    },

    async mark15MinReminderSent(id) {
      if (isMysqlConnected) {
        await mysqlPool.query('UPDATE bookings SET reminder_15m_sent = 1 WHERE id = ?', [id]);
        return true;
      }
      const b = store.bookings.find(item => item.id === id);
      if (b) b.reminder_15m_sent = 1;
      return Boolean(b);
    }
  },

  // PAYMENTS REPO
  payments: {
    async findByBookingId(bookingId) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM payments WHERE booking_id = ?', [bookingId]);
        return rows[0] || null;
      }
      return store.payments.find(p => p.booking_id === bookingId) || null;
    },

    async findByVaNumber(vaNumber) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM payments WHERE va_number = ?', [vaNumber]);
        return rows[0] || null;
      }
      return store.payments.find(p => p.va_number === vaNumber) || null;
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM payments WHERE id = ?', [id]);
        return rows[0] || null;
      }
      return store.payments.find(p => p.id === id) || null;
    },

    async create(data) {
      if (isMysqlConnected) {
        const id = data.id || `PAY-${Date.now()}`;
        await mysqlPool.query(
          `INSERT INTO payments (id, booking_id, payment_method, va_bank, va_number, amount, expired_at, paid_at, status, gateway_transaction_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id, data.booking_id, data.payment_method || 'AUTO_PAYMENT', data.va_bank || 'AUTO',
            data.va_number || null, Number(data.amount), toMysqlDateTime(data.expired_at),
            toMysqlDateTime(data.paid_at), data.status || 'UNPAID', data.gateway_transaction_id || null
          ]
        );
        const [rows] = await mysqlPool.query('SELECT * FROM payments WHERE id = ?', [id]);
        return rows[0];
      }
      const payment = {
        id: data.id || `PAY-${Date.now()}`,
        booking_id: data.booking_id,
        payment_method: data.payment_method || 'AUTO_PAYMENT',
        va_bank: data.va_bank || 'AUTO',
        va_number: data.va_number,
        amount: Number(data.amount),
        expired_at: data.expired_at,
        paid_at: data.paid_at || null,
        status: data.status || 'UNPAID',
        gateway_transaction_id: data.gateway_transaction_id || null,
        created_at: new Date().toISOString()
      };
      store.payments.push(payment);
      return payment;
    },

    async updateStatus(id, status, transactionId = null) {
      if (isMysqlConnected) {
        if (status === 'PAID') {
          const trx = transactionId || `TRX-${Date.now()}`;
          await mysqlPool.query('UPDATE payments SET status = ?, paid_at = NOW(), gateway_transaction_id = ? WHERE id = ?', [status, trx, id]);
        } else {
          await mysqlPool.query('UPDATE payments SET status = ? WHERE id = ?', [status, id]);
        }
        const [rows] = await mysqlPool.query('SELECT * FROM payments WHERE id = ?', [id]);
        return rows[0] || null;
      }
      const p = store.payments.find(item => item.id === id);
      if (p) {
        p.status = status;
        if (status === 'PAID') {
          p.paid_at = new Date().toISOString();
          p.gateway_transaction_id = transactionId || `TRX-${Date.now()}`;
        }
      }
      return p;
    }
  },

  // ACCESS TICKETS REPO
  tickets: {
    async findAll() {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets ORDER BY created_at DESC');
        return rows;
      }
      return store.tickets;
    },

    async findByBookingId(bookingId) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE booking_id = ?', [bookingId]);
        return rows[0] || null;
      }
      return store.tickets.find(t => t.booking_id === bookingId) || null;
    },

    async findByQrToken(qrToken) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE qr_token = ?', [qrToken]);
        return rows[0] || null;
      }
      return store.tickets.find(t => t.qr_token === qrToken) || null;
    },

    async findByPinCode(pinCode) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE pin_code = ?', [pinCode]);
        return rows[0] || null;
      }
      return store.tickets.find(t => t.pin_code === pinCode) || null;
    },

    async create(data) {
      if (isMysqlConnected) {
        const id = data.id || `TCK-${Date.now()}`;
        await mysqlPool.query(
          `INSERT INTO access_tickets (id, booking_id, court_id, qr_token, pin_code, valid_from, valid_until, is_active, access_count, telegram_sent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id, data.booking_id, Number(data.court_id), data.qr_token, data.pin_code,
            toMysqlDateTime(data.valid_from), toMysqlDateTime(data.valid_until),
            data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1,
            0, 1
          ]
        );
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE id = ?', [id]);
        return rows[0];
      }
      const ticket = {
        id: data.id || `TCK-${Date.now()}`,
        booking_id: data.booking_id,
        court_id: Number(data.court_id),
        qr_token: data.qr_token,
        pin_code: data.pin_code,
        valid_from: data.valid_from,
        valid_until: data.valid_until,
        is_active: data.is_active !== undefined ? data.is_active : true,
        access_count: 0,
        last_accessed_at: null,
        telegram_sent: true,
        created_at: new Date().toISOString()
      };
      store.tickets.push(ticket);
      return ticket;
    },

    async recordAccess(id) {
      if (isMysqlConnected) {
        await mysqlPool.query('UPDATE access_tickets SET access_count = access_count + 1, last_accessed_at = NOW() WHERE id = ?', [id]);
        const [rows] = await mysqlPool.query('SELECT * FROM access_tickets WHERE id = ?', [id]);
        return rows[0] || null;
      }
      const t = store.tickets.find(item => item.id === id);
      if (t) {
        t.access_count = (t.access_count || 0) + 1;
        t.last_accessed_at = new Date().toISOString();
      }
      return t;
    },

    async findExpiredActive() {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const nowLocal = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query(
          'SELECT * FROM access_tickets WHERE is_active = 1 AND valid_until < ?',
          [nowLocal]
        );
        return rows;
      }
      return store.tickets.filter(t => t.is_active && new Date(t.valid_until) < now);
    },

    async deactivate(id) {
      if (isMysqlConnected) {
        await mysqlPool.query('UPDATE access_tickets SET is_active = 0 WHERE id = ?', [id]);
        return true;
      }
      const t = store.tickets.find(item => item.id === id);
      if (t) t.is_active = false;
      return true;
    }
  },

  // IOT ACCESS LOGS REPO
  iotLogs: {
    async findAll(limit = 100) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM iot_access_logs ORDER BY accessed_at DESC LIMIT ?', [Number(limit)]);
        return rows;
      }
      return store.iotAccessLogs.slice(0, limit);
    },

    async create(logData) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query(
          `INSERT INTO iot_access_logs (device_id, booking_id, ticket_id, access_method, credential_used, status, denial_reason, relay_triggered, customer_name, court_name)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            logData.device_id, logData.booking_id || null, logData.ticket_id || null,
            logData.access_method, logData.credential_used || null, logData.status,
            logData.denial_reason || null, logData.relay_triggered ? 1 : 0,
            logData.customer_name || null, logData.court_name || null
          ]
        );
        const [rows] = await mysqlPool.query('SELECT * FROM iot_access_logs WHERE id = ?', [res.insertId]);
        return rows[0];
      }
      const newLog = {
        id: store.iotAccessLogs.length ? Math.max(...store.iotAccessLogs.map(l => l.id)) + 1 : 1,
        device_id: logData.device_id,
        booking_id: logData.booking_id || null,
        ticket_id: logData.ticket_id || null,
        access_method: logData.access_method,
        credential_used: logData.credential_used,
        status: logData.status,
        denial_reason: logData.denial_reason || null,
        relay_triggered: Boolean(logData.relay_triggered),
        customer_name: logData.customer_name || null,
        court_name: logData.court_name || null,
        accessed_at: new Date().toISOString()
      };
      store.iotAccessLogs.unshift(newLog);
      return newLog;
    }
  },

  // MEMBERS REPO (Langganan Bulanan & Harga Tetap)
  members: {
    async findAll(filter = {}) {
      if (isMysqlConnected) {
        let query = 'SELECT * FROM members';
        const params = [];
        const conds = [];

        if (filter.status) {
          conds.push('status = ?');
          params.push(filter.status);
        }
        if (filter.search) {
          conds.push('(name LIKE ? OR member_code LIKE ? OR phone LIKE ? OR email LIKE ?)');
          const s = `%${filter.search}%`;
          params.push(s, s, s, s);
        }

        if (conds.length > 0) {
          query += ' WHERE ' + conds.join(' AND ');
        }
        query += ' ORDER BY id DESC';

        const [rows] = await mysqlPool.query(query, params);
        return rows;
      }

      let list = [...(store.members || [])];
      if (filter.status) list = list.filter(m => m.status === filter.status);
      if (filter.search) {
        const s = filter.search.toLowerCase();
        list = list.filter(m =>
          (m.name || '').toLowerCase().includes(s) ||
          (m.member_code || '').toLowerCase().includes(s) ||
          (m.phone || '').includes(s)
        );
      }
      return list.sort((a, b) => b.id - a.id);
    },

    async findById(id) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM members WHERE id = ?', [id]);
        return rows[0] || null;
      }
      return (store.members || []).find(m => m.id === Number(id)) || null;
    },

    async findByCode(code) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM members WHERE member_code = ?', [code]);
        return rows[0] || null;
      }
      return (store.members || []).find(m => m.member_code === code) || null;
    },

    async findByPhone(phone) {
      if (isMysqlConnected) {
        const [rows] = await mysqlPool.query('SELECT * FROM members WHERE phone = ?', [phone]);
        return rows[0] || null;
      }
      return (store.members || []).find(m => m.phone === phone) || null;
    },

    async create(data) {
      const code = data.member_code || `MBR-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;
      const pin = data.pin_code || String(Math.floor(100000 + Math.random() * 900000));
      const today = new Date().toISOString().split('T')[0];
      const endDate = data.end_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
      const price = Number(data.monthly_price) || 850000;

      if (isMysqlConnected) {
        const [res] = await mysqlPool.query(
          `INSERT INTO members (member_code, name, phone, email, package_name, monthly_price, court_id, pin_code, start_date, end_date, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            code,
            data.name,
            data.phone,
            data.email || null,
            data.package_name || 'Member Padel Bulanan (Fixed Rate)',
            price,
            data.court_id || 1,
            pin,
            data.start_date || today,
            endDate,
            data.status || 'ACTIVE',
            data.notes || null
          ]
        );
        return this.findById(res.insertId);
      }

      const newMember = {
        id: (store.members?.length || 0) + 1,
        member_code: code,
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        package_name: data.package_name || 'Member Padel Bulanan (Fixed Rate)',
        monthly_price: price,
        court_id: data.court_id || 1,
        pin_code: pin,
        start_date: data.start_date || today,
        end_date: endDate,
        status: data.status || 'ACTIVE',
        notes: data.notes || null,
        created_at: new Date().toISOString()
      };
      if (!store.members) store.members = [];
      store.members.push(newMember);
      return newMember;
    },

    async update(id, data) {
      if (isMysqlConnected) {
        const fields = [];
        const values = [];
        for (const [k, v] of Object.entries(data)) {
          fields.push(`\`${k}\` = ?`);
          values.push(v);
        }
        if (fields.length > 0) {
          values.push(id);
          await mysqlPool.query(`UPDATE members SET ${fields.join(', ')} WHERE id = ?`, values);
        }
        return this.findById(id);
      }

      const idx = (store.members || []).findIndex(m => m.id === Number(id));
      if (idx !== -1) {
        store.members[idx] = { ...store.members[idx], ...data, updated_at: new Date().toISOString() };
        return store.members[idx];
      }
      return null;
    },

    async renew(id, durationMonths = 1) {
      const member = await this.findById(id);
      if (!member) return null;

      // Extend end_date by durationMonths
      const currentEnd = new Date(member.end_date);
      const baseDate = currentEnd > new Date() ? currentEnd : new Date();
      baseDate.setMonth(baseDate.getMonth() + durationMonths);
      const newEndDate = baseDate.toISOString().split('T')[0];

      return this.update(id, {
        end_date: newEndDate,
        status: 'ACTIVE'
      });
    },

    async delete(id) {
      if (isMysqlConnected) {
        const [res] = await mysqlPool.query('DELETE FROM members WHERE id = ?', [id]);
        return res.affectedRows > 0;
      }
      const initialLen = store.members?.length || 0;
      store.members = (store.members || []).filter(m => m.id !== Number(id));
      return store.members.length < initialLen;
    }
  },

  // APP SETTINGS REPO (Key-Value JSON persisted in MySQL or in-memory)
  settings: {
    _tableReady: false,

    async _ensureTable() {
      if (!isMysqlConnected || this._tableReady) return;
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS app_settings (
          setting_key VARCHAR(100) PRIMARY KEY,
          setting_value TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      this._tableReady = true;
    },

    async get(key) {
      if (isMysqlConnected) {
        await this._ensureTable();
        const [rows] = await mysqlPool.query('SELECT setting_value FROM app_settings WHERE setting_key = ?', [key]);
        if (!rows[0] || rows[0].setting_value == null) return null;
        try {
          return JSON.parse(rows[0].setting_value);
        } catch (_) {
          return rows[0].setting_value;
        }
      }
      if (!store.settings) store.settings = {};
      return store.settings[key] !== undefined ? store.settings[key] : null;
    },

    async set(key, value) {
      if (isMysqlConnected) {
        await this._ensureTable();
        const serialized = typeof value === 'string' ? value : JSON.stringify(value);
        await mysqlPool.query(
          `INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [key, serialized]
        );
        return value;
      }
      if (!store.settings) store.settings = {};
      store.settings[key] = value;
      return value;
    }
  },

  // REPORTS HELPER
  reports: {
    async getDashboardStats() {
      if (isMysqlConnected) {
        const [todayRevenueRows] = await mysqlPool.query(
          `SELECT COALESCE(SUM(total_price), 0) AS todayRevenue, COUNT(*) AS todayBookingsCount 
           FROM bookings 
           WHERE booking_date = CURDATE() AND status IN ('CONFIRMED', 'COMPLETED')`
        );
        const [totalRevenueRows] = await mysqlPool.query(
          `SELECT COALESCE(SUM(total_price), 0) AS totalRevenue 
           FROM bookings 
           WHERE status IN ('CONFIRMED', 'COMPLETED')`
        );
        const [courtCountRows] = await mysqlPool.query('SELECT COUNT(*) AS totalCourts FROM courts');
        const [onlineDevicesRows] = await mysqlPool.query('SELECT COUNT(*) AS onlineDevices FROM iot_devices WHERE status = "ONLINE"');
        const [bookedHoursRows] = await mysqlPool.query(
          `SELECT COALESCE(SUM(duration_hours), 0) AS bookedHours 
           FROM bookings 
           WHERE booking_date = CURDATE() AND status != 'CANCELLED'`
        );

        const totalCourts = Number(courtCountRows[0].totalCourts) || 1;
        const bookedHoursToday = Number(bookedHoursRows[0].bookedHours) || 0;
        const occupancyRate = Math.min(100, Math.round((bookedHoursToday / (totalCourts * 15)) * 100));

        return {
          todayRevenue: Number(todayRevenueRows[0].todayRevenue),
          totalRevenue: Number(totalRevenueRows[0].totalRevenue),
          todayBookingsCount: Number(todayRevenueRows[0].todayBookingsCount),
          occupancyRate,
          totalCourts,
          onlineDevices: Number(onlineDevicesRows[0].onlineDevices)
        };
      }

      const today = new Date().toISOString().split('T')[0];
      const todayBookings = store.bookings.filter(b => b.booking_date === today);
      const paidBookings = store.bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED');

      const todayRevenue = todayBookings
        .filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
        .reduce((sum, b) => sum + Number(b.total_price), 0);

      const totalRevenue = paidBookings.reduce((sum, b) => sum + Number(b.total_price), 0);

      const bookedHoursToday = todayBookings
        .filter(b => b.status !== 'CANCELLED')
        .reduce((sum, b) => sum + Number(b.duration_hours), 0);
      const occupancyRate = Math.min(100, Math.round((bookedHoursToday / (store.courts.length * 15)) * 100));

      return {
        todayRevenue,
        totalRevenue,
        todayBookingsCount: todayBookings.length,
        occupancyRate,
        totalCourts: store.courts.length,
        onlineDevices: store.iotDevices.filter(d => d.status === 'ONLINE').length
      };
    }
  }
};

module.exports = db;
