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
      Pemesanan langsung akan menerbitkan PIN 6 digit & QR Code untuk terminal pintu Hikvision DS-K1T342MFX.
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
      E-Tiket QR Code Pintu Hikvision DS-K1T342MFX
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
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>AKSES 1 PINTU UTAMA (QR CODE ONLY):</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 800, fontFamily: 'monospace', color: '#0f766e', marginTop: '0.2rem' }}>
            {walkInSuccessTicket.ticket?.qr_token}
          </div>
        </div>

        <div style={{ width: '100%', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div>Pelanggan: <strong>{walkInSuccessTicket.customer_name}</strong></div>
          <div>Fasilitas: <strong>{walkInSuccessTicket.court_name}</strong></div>
          <div>Waktu: <strong>{walkInSuccessTicket.booking_date} ({walkInSuccessTicket.start_time.slice(0,5)} - {walkInSuccessTicket.end_time.slice(0,5)})</strong></div>
        </div>

        <div style={{
          width: '100%',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '8px',
          padding: '0.65rem 0.8rem',
          fontSize: '0.76rem',
          color: '#166534',
          lineHeight: 1.4
        }}>
          ✓ <strong>Perangkat Fisik Hikvision (10.2.11.20):</strong> QR Code otomatis aktif di 1 Pintu Utama Hikvision (tanpa PIN).
        </div>
        <div style={{ width: '100%' }}>
          <button
            onClick={() => window.print()}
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
