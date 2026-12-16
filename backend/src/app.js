const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const notificationService = require('./services/notificationService');
const { isDemoModeEnabled, isPaymentSimulationEnabled, isMemoryFallbackAllowed } = require('./config/constants');
const { errorHandler } = require('./middleware/errorHandler');

// Route modules
const authRoutes = require('./routes/authRoutes');
const courtRoutes = require('./routes/courtRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const iotRoutes = require('./routes/iotRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const memberRoutes = require('./routes/memberRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
app.set('trust proxy', 1);

const baseCorsOptions = {
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Device-Id',
    'X-Device-Key',
    'X-Webhook-Signature',
    'X-Webhook-Secret',
    'X-Hikvision-Secret'
  ]
};

const corsOptionsDelegate = (req, callback) => {
  const origin = req.header('Origin');
  if (!origin) {
    return callback(null, { ...baseCorsOptions, origin: true });
  }

  const rawCors = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.trim() : '';
  if (rawCors === '*') {
    return callback(null, { ...baseCorsOptions, origin: true });
  }

  if (rawCors) {
    const allowedList = rawCors.split(',').map((s) => s.trim()).filter(Boolean);
    return callback(null, { ...baseCorsOptions, origin: allowedList.includes(origin) });
  }

  const host = req.get('host');
  const sameOrigin = host ? `${req.protocol}://${host}` : '';
  if (sameOrigin && origin === sameOrigin) {
    return callback(null, { ...baseCorsOptions, origin: true });
  }

  if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return callback(null, { ...baseCorsOptions, origin: true });
  }

  return callback(null, { ...baseCorsOptions, origin: false });
};

// Middlewares
app.use(cors(corsOptionsDelegate));

const jsonParserDefault = express.json({
  limit: '1mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
});
const jsonParserUpload = express.json({ limit: '15mb' });

app.use((req, res, next) => {
  if (req.path === '/api/courts/upload-images' && req.method === 'POST') {
    return jsonParserUpload(req, res, next);
  }
  return jsonParserDefault(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Static uploaded files (gambar lapangan)
const uploadsDir = path.join(__dirname, '../public/uploads');
fs.mkdirSync(path.join(uploadsDir, 'courts'), { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Simple request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString('id-ID')}] ${req.method} ${req.originalUrl}`);
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/iot', iotRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/notifications', notificationRoutes);

// API Status endpoint
app.get('/api/status', (req, res) => {
  const dbStatus = db.getStatus();
  const isDegraded = process.env.NODE_ENV === 'production' && !isMemoryFallbackAllowed() && !db.isMysql();

  res.status(isDegraded ? 503 : 200).json({
    status: isDegraded ? 'DEGRADED' : 'ONLINE',
    service: 'PatraBooking API & IoT Gateway',
    version: '1.0.0',
    database: dbStatus,
    demoMode: isDemoModeEnabled(),
    paymentSimulationEnabled: isPaymentSimulationEnabled(),
    telegramConfigured: notificationService.isConfigured(),
    timestamp: new Date().toISOString()
  });
});

// Live Auto-Refresh (SSE) saat build frontend berubah atau server restart
const frontendDist = path.join(__dirname, '../../frontend/dist');
const indexHtmlPath = path.join(frontendDist, 'index.html');
const serverBootId = Date.now().toString(36);
const reloadClients = new Set();

function computeDistVersion() {
  try {
    if (fs.existsSync(indexHtmlPath)) {
      const stat = fs.statSync(indexHtmlPath);
      return `${serverBootId}-${Math.floor(stat.mtimeMs)}`;
    }
  } catch (_) {}
  return serverBootId;
}

let buildVersion = computeDistVersion();

function notifyReloadClients() {
  const nextVersion = computeDistVersion();
  if (nextVersion !== buildVersion && fs.existsSync(indexHtmlPath)) {
    buildVersion = nextVersion;
    for (const client of reloadClients) {
      try {
        client.write(`data: ${buildVersion}\n\n`);
      } catch (_) {}
    }
  }
}

if (fs.existsSync(frontendDist) && process.env.NODE_ENV !== 'test') {
  let reloadTimer = null;
  try {
    fs.watch(frontendDist, { persistent: false }, (_eventType, filename) => {
      if (filename && filename !== 'index.html') return;
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(notifyReloadClients, 350);
    });
  } catch (err) {
    console.warn('[AutoRefresh] fs.watch tidak tersedia:', err.message);
  }
}

app.get('/api/dev-reload', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  res.write(`data: ${buildVersion}\n\n`);
  reloadClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (_) {}
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    reloadClients.delete(res);
  });
});

// Static frontend serving (if built)
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
    }
  }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/assets') || req.path.includes('.')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(indexHtmlPath);
  });
} else {
  // If frontend not built yet, show API welcome
  app.get('/', (req, res) => {
    res.json({
      status: 'ONLINE',
      service: 'PatraBooking API & IoT Gateway',
      version: '1.0.0',
      message: 'Backend API is running. Run `npm run dev` in frontend directory for React UI.'
    });
  });
}

// 404 Handler for unhandled API calls
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.` });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
