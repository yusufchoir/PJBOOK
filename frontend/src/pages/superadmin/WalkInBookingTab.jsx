import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function WalkInBookingTab({
  courts,
  walkInForm,
  setWalkInForm,
  walkInSuccessTicket,
  handleWalkInSubmit
}) {
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!walkInForm.court_id || !walkInForm.booking_date) return;
    let active = true;
    const fetchSlots = async (showLoader = false) => {
      if (showLoader) setLoadingSlots(true);
      try {
        const res = await api.getCourtSlots(walkInForm.court_id, walkInForm.booking_date);
        if (active && res?.success && Array.isArray(res.slots)) {
          setSlots(res.slots);
        }
      } catch (_) {}
      if (active && showLoader) setLoadingSlots(false);
    };
    fetchSlots(true);
    const timer = setInterval(() => fetchSlots(false), 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [walkInForm.court_id, walkInForm.booking_date]);

  const isSlotValidForDuration = (slotTime, duration) => {
    if (!slots || slots.length === 0) return true;
    if (duration >= 24) {
      return slots.every(s => s.is_available);
    }
    const startIdx = slots.findIndex(s => s.time === slotTime);
    if (startIdx === -1) return false;
    for (let i = 0; i < duration; i++) {
      const nextSlot = slots[startIdx + i];
      if (!nextSlot || !nextSlot.is_available) return false;
    }
    return true;
  };

  const handlePrintTicket = () => {
    if (!walkInSuccessTicket) return;
    const esc = (val) => String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const qrImg = walkInSuccessTicket.ticket?.qrDataUrl || '';
    const qrToken = walkInSuccessTicket.ticket?.qr_token || '-';
    const pinCode = walkInSuccessTicket.ticket?.pin_code || '';
    const bookingCode = walkInSuccessTicket.booking_code || walkInSuccessTicket.id || '-';
    const customerName = walkInSuccessTicket.customer_name || '-';
    const courtName = walkInSuccessTicket.court_name || '-';
    const bookingDate = String(walkInSuccessTicket.booking_date || '').slice(0, 10);
    const startTime = String(walkInSuccessTicket.start_time || '').slice(0, 5);
    const endTime = String(walkInSuccessTicket.end_time || '').slice(0, 5);

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>E-Tiket QR Code Pintu - ${esc(bookingCode)}</title>
  <style>
    @page { margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      display: flex;
      justify-content: center;
      background: #ffffff;
    }
    .ticket {
      width: 320px;
      border: 2px dashed #94a3b8;
      border-radius: 14px;
      padding: 20px;
      text-align: center;
    }
    .title {
      font-size: 16px;
      font-weight: 800;
      margin: 0 0 12px;
      color: #0f172a;
    }
    .qr-box {
      display: inline-block;
      padding: 8px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #ffffff;
      margin-bottom: 10px;
    }
    .qr-box img {
      width: 190px;
      height: 190px;
      display: block;
    }
    .code-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.05em;
    }
    .code-value {
      font-size: 16px;
      font-weight: 800;
      font-family: monospace;
      color: #0f766e;
      margin: 4px 0 12px;
    }
    .pin-value {
      font-size: 18px;
      font-weight: 800;
      font-family: monospace;
      letter-spacing: 0.18em;
      color: #0f2942;
      margin: 2px 0 12px;
    }
    .details {
      text-align: left;
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
      font-size: 13px;
      line-height: 1.6;
    }
    .details div {
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <div class="ticket">
    <h1 class="title">E-Tiket QR Code Pintu</h1>
    ${qrImg ? `<div class="qr-box"><img src="${qrImg}" alt="QR Code" /></div>` : ''}
    <div class="code-label">KODE AKSES QR</div>
    <div class="code-value">${esc(qrToken)}</div>
    ${pinCode ? `<div class="code-label">PIN PINTU (6 DIGIT)</div><div class="pin-value">${esc(pinCode)}</div>` : ''}
    <div class="details">
      <div>Kode Booking: <strong>${esc(bookingCode)}</strong></div>
      <div>Pelanggan: <strong>${esc(customerName)}</strong></div>
      <div>Fasilitas: <strong>${esc(courtName)}</strong></div>
      <div>Waktu: <strong>${esc(bookingDate)} (${esc(startTime)} - ${esc(endTime)})</strong></div>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    };

    const imgEl = doc.querySelector('img');
    if (imgEl && !imgEl.complete) {
      imgEl.onload = triggerPrint;
      imgEl.onerror = triggerPrint;
    } else {
      setTimeout(triggerPrint, 100);
    }
  };

  return (
<div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(320px, 1.1fr)', gap: '1.35rem' }}>
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>
      Buat Booking Baru (Super Admin Override)
    </h2>
    <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1.25rem' }}>
      Pemesanan langsung akan menerbitkan PIN 6 digit &amp; QR Code untuk terminal pintu otomatis.
    </p>

    <form onSubmit={handleWalkInSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NAMA PELANGGAN *</label>
        <input
          type="text"
          required
          style={{
            width: '100%',
            marginTop: '0.3rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.85rem'
          }}
          placeholder="Contoh: Budi Santoso"
          value={walkInForm.customer_name}
          onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_name: e.target.value }))}
        />
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NO. HP / TELEGRAM</label>
        <input
          type="tel"
          style={{
            width: '100%',
            marginTop: '0.3rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.85rem'
          }}
          placeholder="0812xxxxxx"
          value={walkInForm.customer_phone}
          onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_phone: e.target.value }))}
        />
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>
          EMAIL PELANGGAN (NOTIFIKASI PENGINGAT 15 MENIT)
        </label>
        <input
          type="email"
          style={{
            width: '100%',
            marginTop: '0.3rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.85rem'
          }}
          placeholder="email.pelanggan@domain.com"
          value={walkInForm.customer_email || ''}
          onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_email: e.target.value }))}
        />
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>PILIH FASILITAS LAPANGAN *</label>
        <select
          style={{
            width: '100%',
            marginTop: '0.3rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.85rem'
          }}
          value={walkInForm.court_id}
          onChange={(e) => setWalkInForm(prev => ({ ...prev, court_id: e.target.value }))}
        >
          {courts.map(c => (
            <option key={c.id} value={c.id}>
              {c.name} - Rp {Number(c.hourly_rate).toLocaleString('id-ID')}/jam
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>TANGGAL *</label>
          <input
            type="date"
            required
            style={{
              width: '100%',
              marginTop: '0.3rem',
              padding: '0.6rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              color: '#0f172a',
              fontSize: '0.82rem'
            }}
            value={walkInForm.booking_date}
            onChange={(e) => setWalkInForm(prev => ({ ...prev, booking_date: e.target.value }))}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>DURASI *</label>
          <select
            style={{
              width: '100%',
              marginTop: '0.3rem',
              padding: '0.6rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              color: '#0f172a',
              fontSize: '0.82rem'
            }}
            value={walkInForm.duration_hours}
            onChange={(e) => setWalkInForm(prev => ({ ...prev, duration_hours: Number(e.target.value) }))}
          >
            {Array.from({ length: 8 }, (_, idx) => idx + 1).map(h => (
              <option key={h} value={h}>{h} Jam</option>
            ))}
            <option value={24}>1 Hari (24 Jam)</option>
          </select>
        </div>
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>
          PILIH JAM MULAI SESI (24 JAM — SINKRON REAL-TIME DENGAN PELANGGAN) *
        </label>
        {loadingSlots ? (
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.4rem' }}>Memuat slot tersedia...</div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(66px, 1fr))',
            gap: '0.4rem',
            marginTop: '0.4rem',
            maxHeight: '170px',
            overflowY: 'auto',
            padding: '0.2rem'
          }}>
            {slots.map(s => {
              const isSelected = String(walkInForm.start_time || '').slice(0, 5) === s.time;
              const isBooked = !s.is_available;
              const dur = Number(walkInForm.duration_hours || 1);
              const isSlotValid = s.is_available && isSlotValidForDuration(s.time, dur);
              const isInsufficientDuration = s.is_available && !isSlotValid;
              return (
                <button
                  key={s.time}
                  type="button"
                  disabled={!isSlotValid}
                  onClick={() => setWalkInForm(prev => ({ ...prev, start_time: s.time }))}
                  title={isBooked ? 'Sudah dibooking' : isInsufficientDuration ? `Tersedia, tetapi durasi ${dur} jam bentrok slot berikutnya` : 'Tersedia'}
                  style={{
                    padding: '0.45rem 0.25rem',
                    borderRadius: '7px',
                    border: isSelected
                      ? '1.5px solid #0f2942'
                      : isBooked
                        ? '1px solid #fecaca'
                        : isInsufficientDuration
                          ? '1px dashed #fcd34d'
                          : '1px solid #cbd5e1',
                    background: isSelected
                      ? '#0f2942'
                      : isBooked
                        ? '#fef2f2'
                        : isInsufficientDuration
                          ? '#fffbeb'
                          : '#f8fafc',
                    color: isSelected
                      ? '#ffffff'
                      : isBooked
                        ? '#dc2626'
                        : isInsufficientDuration
                          ? '#b45309'
                          : '#0f172a',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: isSlotValid ? 'pointer' : 'not-allowed',
                    textDecoration: isBooked ? 'line-through' : 'none',
                    opacity: isBooked ? 0.85 : isInsufficientDuration ? 0.75 : 1
                  }}
                >
                  {s.time}
                </button>
              );
            })}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.45rem', fontSize: '0.7rem', color: '#64748b' }}>
          <span><strong style={{ color: '#dc2626' }}>■</strong> Sudah Dibooking</span>
          <span><strong style={{ color: '#b45309' }}>■</strong> Sisa &lt; {walkInForm.duration_hours} Jam</span>
          <span><strong style={{ color: '#0f2942' }}>■</strong> Dipilih</span>
        </div>
      </div>

      <button
        type="submit"
        style={{
          marginTop: '0.5rem',
          padding: '0.75rem',
          borderRadius: '10px',
          border: 'none',
          background: '#12233d',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '0.88rem',
          cursor: 'pointer'
        }}
      >
        Simpan Booking & Terbitkan Tiket Pintu
      </button>
    </form>
  </div>

  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  }}>
    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
      E-Tiket QR Code Pintu
    </h2>

    {walkInSuccessTicket ? (
      <div style={{
        background: '#f8fafc',
        border: '2px dashed #cbd5e1',
        borderRadius: '14px',
        padding: '1.35rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        alignItems: 'center'
      }}>
        {walkInSuccessTicket.ticket?.qrDataUrl && (
          <img
            src={walkInSuccessTicket.ticket.qrDataUrl}
            alt="QR"
            style={{ width: '165px', height: '165px', background: '#fff', padding: '8px', borderRadius: '12px', border: '1px solid #e2e8f0' }}
          />
        )}

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>KODE AKSES QR:</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 800, fontFamily: 'monospace', color: '#0f766e', marginTop: '0.2rem' }}>
            {walkInSuccessTicket.ticket?.qr_token}
          </div>
          {walkInSuccessTicket.ticket?.pin_code && (
            <div style={{ marginTop: '0.45rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b' }}>PIN PINTU (6 DIGIT):</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, fontFamily: 'monospace', letterSpacing: '0.15em', color: '#0f2942' }}>
                {walkInSuccessTicket.ticket.pin_code}
              </div>
            </div>
          )}
        </div>

        <div style={{ width: '100%', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div>Pelanggan: <strong>{walkInSuccessTicket.customer_name}</strong></div>
          <div>Fasilitas: <strong>{walkInSuccessTicket.court_name}</strong></div>
          <div>Waktu: <strong>{walkInSuccessTicket.booking_date} ({walkInSuccessTicket.start_time.slice(0,5)} - {walkInSuccessTicket.end_time.slice(0,5)})</strong></div>
        </div>

        <div style={{ width: '100%' }}>
          <button
            type="button"
            onClick={handlePrintTicket}
            style={{
              width: '100%',
              padding: '0.65rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Cetak Tiket QR Code
          </button>
        </div>
      </div>
    ) : (
      <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', fontSize: '0.85rem' }}>
        Isi formulir di sebelah kiri atau klik salah satu jadwal untuk melihat QR Code akses pintu.
      </div>
    )}
  </div>
</div>
  );
}
