const QRCode = require('qrcode');
const db = require('../db');
const hikvisionService = require('../services/hikvisionService');
const paymentService = require('../services/paymentService');

async function buildMemberQrisPayment(member, durationMonths = 1) {
  const amount = Math.round(Number(member.monthly_price || 0) * Math.max(1, Number(durationMonths) || 1));
  const staticQris = (process.env.QRIS_STATIC_STRING || '').trim();
  const dynamicPayload = paymentService.buildDynamicQrisPayload(staticQris, amount);

  let qrisQrUrl = null;
  let isDynamicQris = false;
  if (dynamicPayload) {
    try {
      qrisQrUrl = await QRCode.toDataURL(dynamicPayload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 280,
        color: { dark: '#0f2942', light: '#ffffff' }
      });
      isDynamicQris = true;
    } catch (err) {
      console.error('[Member QRIS Generate Error]', err.message);
    }
  }

  return {
    payment_method: 'QRIS',
    merchant_name: 'PJBOOKING (QRIS DUMMY)',
    amount,
    duration_months: Math.max(1, Number(durationMonths) || 1),
    ref_code: `QRIS-${member.member_code || member.id}`,
    qris_qr_url: qrisQrUrl,
    is_dynamic_qris: isDynamicQris
  };
}

class MemberController {
  // GET /api/members
  async getAllMembers(req, res, next) {
    try {
      const { status, search } = req.query;
      const members = await db.members.findAll({ status, search });
      res.json({
        success: true,
        count: members.length,
        data: members
      });
    } catch (err) {
      next(err);
    }
  }

  // GET /api/members/:id
  async getMemberById(req, res, next) {
    try {
      const member = await db.members.findById(req.params.id);
      if (!member) {
        return res.status(404).json({ success: false, message: 'Member tidak ditemukan.' });
      }
      res.json({ success: true, data: member });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/members
  async createMember(req, res, next) {
    try {
      const { name, phone, email, package_name, monthly_price, court_id, pin_code, start_date, notes } = req.body;
      if (!name || !phone) {
        return res.status(400).json({ success: false, message: 'Nama dan No. HP / Telegram wajib diisi.' });
      }

      const pin = 'QRONLY';

      const member = await db.members.create({
        name,
        phone,
        email,
        package_name: package_name || 'Meeting Room Reguler',
        monthly_price: Number(monthly_price) || 850000,
        court_id: court_id || 1,
        pin_code: pin,
        start_date: start_date || new Date().toISOString().split('T')[0],
        notes: notes || null
      });

      // Sinkronisasi otomatis hak akses User & PIN Member ke Terminal Fisik Hikvision DS-K1T342MFX
      let hikvisionSync = null;
      try {
        const device = await db.iotDevices.findByCourtId(member.court_id || 1) || (await db.iotDevices.findAll())[0];
        if (device) {
          const fakeTicket = {
            id: `MBR-${member.id}`,
            qr_token: member.member_code,
            pin_code: member.pin_code,
            valid_from: `${member.start_date} 00:00:00`,
            valid_until: `${member.end_date} 23:59:59`
          };
          const fakeBooking = {
            id: `MEMBER-${member.member_code}`,
            customer_name: `[MEMBER] ${member.name}`
          };
          hikvisionSync = await hikvisionService.provisionTicketToTerminal(device, fakeBooking, fakeTicket);
        }
      } catch (hErr) {
        console.error('[Member Hikvision Provision Error]', hErr.message);
      }

      const qrisPayment = await buildMemberQrisPayment(member, 1);

      res.status(201).json({
        success: true,
        message: `Member ${member.name} (${member.member_code}) berhasil didaftarkan. Silakan selesaikan pembayaran QRIS.`,
        data: member,
        qrisPayment,
        hikvisionSync
      });
    } catch (err) {
      next(err);
    }
  }

  // PUT /api/members/:id
  async updateMember(req, res, next) {
    try {
      const { name, phone, email, package_name, monthly_price, pin_code, status, notes } = req.body;
      const existing = await db.members.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Member tidak ditemukan.' });
      }

      const updated = await db.members.update(req.params.id, {
        ...(name && { name }),
        ...(phone && { phone }),
        ...(email !== undefined && { email }),
        ...(package_name && { package_name }),
        ...(monthly_price !== undefined && { monthly_price: Number(monthly_price) }),
        ...(pin_code && { pin_code }),
        ...(status && { status }),
        ...(notes !== undefined && { notes })
      });

      // Update PIN di Hikvision jika berubah
      if (pin_code && pin_code !== existing.pin_code) {
        try {
          const device = await db.iotDevices.findByCourtId(updated.court_id || 1) || (await db.iotDevices.findAll())[0];
          if (device) {
            const fakeTicket = {
              id: `MBR-${updated.id}`,
              qr_token: updated.member_code,
              pin_code: updated.pin_code,
              valid_from: `${updated.start_date} 00:00:00`,
              valid_until: `${updated.end_date} 23:59:59`
            };
            const fakeBooking = {
              id: `MEMBER-${updated.member_code}`,
              customer_name: `[MEMBER] ${updated.name}`
            };
            await hikvisionService.provisionTicketToTerminal(device, fakeBooking, fakeTicket);
          }
        } catch (_) {}
      }

      res.json({
        success: true,
        message: 'Data member berhasil diperbarui.',
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/members/:id/renew
  async renewMembership(req, res, next) {
    try {
      const { duration_months = 1 } = req.body;
      const renewed = await db.members.renew(req.params.id, Number(duration_months) || 1);
      if (!renewed) {
        return res.status(404).json({ success: false, message: 'Member tidak ditemukan.' });
      }

      // Perpanjang masa aktif PIN di Terminal Fisik Hikvision DS-K1T342MFX
      try {
        const device = await db.iotDevices.findByCourtId(renewed.court_id || 1) || (await db.iotDevices.findAll())[0];
        if (device) {
          const fakeTicket = {
            id: `MBR-${renewed.id}`,
            qr_token: renewed.member_code,
            pin_code: renewed.pin_code,
            valid_from: `${renewed.start_date} 00:00:00`,
            valid_until: `${renewed.end_date} 23:59:59`
          };
          const fakeBooking = {
            id: `MEMBER-${renewed.member_code}`,
            customer_name: `[MEMBER] ${renewed.name}`
          };
          await hikvisionService.provisionTicketToTerminal(device, fakeBooking, fakeTicket);
        }
      } catch (hErr) {
        console.error('[Renew Hikvision Sync Error]', hErr.message);
      }

      const qrisPayment = await buildMemberQrisPayment(renewed, Number(duration_months) || 1);

      res.json({
        success: true,
        message: `Langganan member ${renewed.name} berhasil diperpanjang hingga ${renewed.end_date}. Silakan selesaikan pembayaran QRIS.`,
        data: renewed,
        qrisPayment
      });
    } catch (err) {
      next(err);
    }
  }

  // GET /api/members/:id/qris
  async getMemberQris(req, res, next) {
    try {
      const member = await db.members.findById(req.params.id);
      if (!member) {
        return res.status(404).json({ success: false, message: 'Member tidak ditemukan.' });
      }
      const durationMonths = Number(req.query.months) || 1;
      const qrisPayment = await buildMemberQrisPayment(member, durationMonths);
      res.json({
        success: true,
        data: { member, qrisPayment }
      });
    } catch (err) {
      next(err);
    }
  }

  // DELETE /api/members/:id
  async deleteMember(req, res, next) {
    try {
      const member = await db.members.findById(req.params.id);
      if (!member) {
        return res.status(404).json({ success: false, message: 'Member tidak ditemukan.' });
      }

      // Revoke user dari Hikvision
      try {
        const device = await db.iotDevices.findByCourtId(member.court_id || 1) || (await db.iotDevices.findAll())[0];
        if (device) {
          const employeeNo = hikvisionService.generateEmployeeNo(`MBR-${member.id}`, `MEMBER-${member.member_code}`);
          await hikvisionService.revokeTicketFromTerminal(device, employeeNo);
        }
      } catch (_) {}

      await db.members.delete(req.params.id);
      res.json({ success: true, message: `Member ${member.name} (${member.member_code}) berhasil dihapus.` });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new MemberController();
