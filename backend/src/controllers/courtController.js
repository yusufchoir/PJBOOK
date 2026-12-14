const fs = require('fs');
const path = require('path');
const db = require('../db');

class CourtController {
  async getAll(req, res, next) {
    try {
      const { category } = req.query;
      const courts = await db.courts.findAll(category);
      res.json({ success: true, count: courts.length, data: courts });
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const court = await db.courts.findById(id);
      if (!court) {
        return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan.' });
      }
      res.json({ success: true, data: court });
    } catch (err) {
      next(err);
    }
  }

  async getSlots(req, res, next) {
    try {
      const { id } = req.params;
      const date = req.query.date || new Date().toISOString().split('T')[0];

      const court = await db.courts.findById(id);
      if (!court) {
        return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan.' });
      }

      // Generate slot booking 24 jam penuh (00:00 - 23:00)
      const bookingsOnDate = await db.bookings.findAll({ date, court_id: id });
      const activeBookings = bookingsOnDate.filter(b => b.status === 'CONFIRMED' || b.status === 'PENDING');

      const slots = [];
      for (let hour = 0; hour < 24; hour++) {
        const timeStr = `${hour.toString().padStart(2, '0')}:00`;
        const nextHour = (hour + 1) % 24;
        const nextHourStr = `${nextHour.toString().padStart(2, '0')}:00`;

        const isBooked = activeBookings.some(b => {
          if (Number(b.duration_hours) >= 24) return true;
          const bStart = b.start_time.slice(0, 5);
          const rawEnd = b.end_time.slice(0, 5);
          if (bStart === rawEnd) return true;
          const bEnd = rawEnd === '00:00' ? '24:00' : rawEnd;
          if (bEnd > bStart) {
            return timeStr >= bStart && timeStr < bEnd;
          }
          return timeStr >= bStart || timeStr < rawEnd;
        });

        slots.push({
          time: timeStr,
          slot_label: `${timeStr} - ${nextHourStr}`,
          is_available: !isBooked
        });
      }

      res.json({
        success: true,
        court_id: Number(id),
        court_name: court.name,
        date,
        hourly_rate: court.hourly_rate,
        slots
      });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const { code, name, category, hourly_rate, open_time, close_time, iot_device_id, description, image_url, images } = req.body;

      if (!name || !category || !hourly_rate) {
        return res.status(400).json({ success: false, message: 'Nama, jenis lapangan/kategori, dan tarif per jam wajib diisi.' });
      }

      // Gunakan device access door yang dipilih, atau default ke device pertama jika field tidak dikirim
      let targetDeviceId;
      if (iot_device_id !== undefined) {
        targetDeviceId = String(iot_device_id || '').trim() || null;
      } else {
        const devices = await db.iotDevices.findAll();
        targetDeviceId = devices[0]?.id || 'IOT-GATE-PADL-01';
      }

      // Pastikan kode lapangan unik jika tidak diisi atau sudah ada
      const existingCourts = await db.courts.findAll();
      let finalCode = (code || '').trim().toUpperCase();
      if (!finalCode || existingCourts.some(c => c.code.toUpperCase() === finalCode)) {
        const prefix = category.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'CRT';
        finalCode = `${prefix}-${String(existingCourts.length + 1).padStart(2, '0')}`;
        if (existingCourts.some(c => c.code.toUpperCase() === finalCode)) {
          finalCode = `${prefix}-${Date.now().toString().slice(-4)}`;
        }
      }

      const court = await db.courts.create({
        code: finalCode,
        name,
        category,
        hourly_rate: Number(hourly_rate),
        open_time: open_time || '07:00:00',
        close_time: close_time || '23:00:00',
        iot_device_id: targetDeviceId,
        description: description || `Fasilitas ${category}`,
        image_url,
        images
      });

      res.status(201).json({ success: true, message: 'Jenis lapangan & harga berhasil ditambahkan.', data: court });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const payload = { ...req.body };
      if (payload.iot_device_id !== undefined) {
        payload.iot_device_id = String(payload.iot_device_id || '').trim() || null;
      }
      const updated = await db.courts.update(id, payload);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan.' });
      }
      res.json({ success: true, message: 'Data lapangan berhasil diperbarui.', data: updated });
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const success = await db.courts.delete(id);
      if (!success) {
        return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan.' });
      }
      res.json({ success: true, message: 'Lapangan berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  }

  async uploadImages(req, res, next) {
    try {
      const { images } = req.body;
      if (!Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ success: false, message: 'Tidak ada gambar yang diupload.' });
      }
      if (images.length > 10) {
        return res.status(400).json({ success: false, message: 'Maksimal 10 gambar per permintaan upload.' });
      }

      const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
      const uploadDir = path.join(__dirname, '../../public/uploads/courts');
      fs.mkdirSync(uploadDir, { recursive: true });

      const urls = [];
      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        if (!item || !item.dataUrl) continue;
        const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i.exec(item.dataUrl);
        if (!match) continue;

        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const buffer = Buffer.from(match[2], 'base64');
        if (buffer.length > MAX_IMAGE_BYTES) {
          return res.status(413).json({
            success: false,
            message: 'Ukuran gambar melebihi batas maksimal 5 MB per file.'
          });
        }
        const filename = `court-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        fs.writeFileSync(path.join(uploadDir, filename), buffer);
        urls.push(`/uploads/courts/${filename}`);
      }

      if (urls.length === 0) {
        return res.status(400).json({ success: false, message: 'Format gambar tidak valid. Gunakan JPG, PNG, WEBP, atau GIF.' });
      }

      res.json({ success: true, urls });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new CourtController();
