const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const http = require('http');
const db = require('./db');
const app = require('./app');
const hikvisionService = require('./services/hikvisionService');
const reminderService = require('./services/reminderService');
const emailService = require('./services/emailService');
const duitkuService = require('./services/duitkuService');
const xenditService = require('./services/xenditService');
const paymentService = require('./services/paymentService');

const CUSTOMER_PORT = Number(process.env.PORT) || 5050;
const ADMIN_PORT = Number(process.env.ADMIN_PORT) || 5051;
const SUPERADMIN_PORT = Number(process.env.SUPERADMIN_PORT) || 5052;
const ENABLE_MULTI_PORT =
  process.env.ENABLE_MULTI_PORT === 'true' ||
  (process.env.NODE_ENV !== 'production' && process.env.ENABLE_MULTI_PORT !== 'false');

const customerServer = http.createServer(app);
const adminServer = ENABLE_MULTI_PORT && ADMIN_PORT !== CUSTOMER_PORT ? http.createServer(app) : null;
const superAdminServer = ENABLE_MULTI_PORT && SUPERADMIN_PORT !== CUSTOMER_PORT && SUPERADMIN_PORT !== ADMIN_PORT
  ? http.createServer(app)
  : null;

async function start() {
  try {
    const dbStatus = await db.init();
    await duitkuService.loadFromDb(db);
    await xenditService.loadFromDb(db);
    await paymentService.loadProviderFromDb(db);
    await emailService.loadFromDb(db);

    customerServer.listen(CUSTOMER_PORT, () => {
      console.log(`\n==================================================================`);
      console.log(`🚀 PatraBooking Server Running (Port ${CUSTOMER_PORT})!`);
      console.log(`------------------------------------------------------------------`);
      console.log(`🗄️  Database Mode          : ${dbStatus.mode.toUpperCase()}`);
      if (dbStatus.warning) {
        console.log(`⚠️  Database Warning       : ${dbStatus.warning}`);
      }
      console.log(`🏸 Portal Customer Booking : http://localhost:${CUSTOMER_PORT}`);
      console.log(`📱 Aplikasi Mobile PJBOOK  : http://localhost:${CUSTOMER_PORT}/pjbook`);
      console.log(`👔 Portal Admin Kasir      : http://localhost:${CUSTOMER_PORT}/admin`);
      console.log(`👑 Portal Super Admin      : http://localhost:${CUSTOMER_PORT}/superadmin`);
      console.log(`🚪 Hardware Hikvision Fisik : ${process.env.HIKVISION_IP || 'belum dikonfigurasi'} (Model: DS-K1T342MFX)`);
      console.log(`📧 Email Alarm 15 Menit     : ${emailService.isConfigured() ? `AKTIF (${emailService.getConfig().smtp_user})` : 'MODE SIMULASI LOG (atur di Super Admin -> Pengaturan atau .env)'}`);
      console.log(`💳 Payment Gateway Aktif    : ${paymentService.getActiveProvider()} | Duitku: ${duitkuService.isConfigured() ? `AKTIF (${duitkuService.getConfig().env.toUpperCase()})` : 'NONAKTIF'} | Xendit: ${xenditService.isConfigured() ? `AKTIF (${xenditService.getConfig().env.toUpperCase()})` : 'NONAKTIF'}`);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`------------------------------------------------------------------`);
        console.log(`Akun Default Seed (Dev): superadmin@patrabooking.com & admin@patrabooking.com`);
      }
      console.log(`==================================================================\n`);
    });

    if (adminServer) {
      adminServer.listen(ADMIN_PORT, () => {
        console.log(`[Admin Portal] Listening on http://localhost:${ADMIN_PORT}`);
      });
    }

    if (superAdminServer) {
      superAdminServer.listen(SUPERADMIN_PORT, () => {
        console.log(`[SuperAdmin Portal] Listening on http://localhost:${SUPERADMIN_PORT}`);
      });
    }

    if (process.env.NODE_ENV !== 'test') {
      // Auto-cleanup expired tickets, auto-sync active tickets today, & 15-min email alarm
      setTimeout(async () => {
        try {
          await reminderService.checkAndSend15MinAlarms(db);
          await hikvisionService.cleanupExpiredFromTerminal(db);
          const devices = await db.iotDevices.findAll();
          const device = devices[0];
          if (!device) return;
          const now = new Date();
          const pad = (n) => String(n).padStart(2, '0');
          const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
          const nowLocal = `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
          const bookings = await db.bookings.findAll({ date: today });
          for (const b of bookings.filter(item => item.status === 'CONFIRMED')) {
            const ticket = await db.tickets.findByBookingId(b.id);
            if (ticket && ticket.is_active && String(ticket.valid_until) >= nowLocal) {
              await hikvisionService.provisionTicketToTerminal(device, b, ticket);
            }
          }
        } catch (err) {
          console.warn('[Hikvision Startup Sync Notice]', err.message);
        }
      }, 2500);

      const bgInterval = setInterval(() => {
        hikvisionService.cleanupExpiredFromTerminal(db);
        reminderService.checkAndSend15MinAlarms(db);
      }, 60000);
      if (bgInterval.unref) bgInterval.unref();
    }
  } catch (err) {
    console.error(`[FATAL] Server gagal dimulai: ${err.message}`);
    process.exit(1);
  }
}

function shutdown() {
  customerServer.close();
  if (adminServer) adminServer.close();
  if (superAdminServer) superAdminServer.close();
  db.close().finally(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();
