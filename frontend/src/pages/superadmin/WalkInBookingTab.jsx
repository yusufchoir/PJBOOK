import React from 'react';

export default function WalkInBookingTab({
  courts,
  walkInForm,
  setWalkInForm,
  walkInSuccessTicket,
  handleWalkInSubmit
}) {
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

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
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
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>JAM MULAI *</label>
          <input
            type="time"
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
            value={walkInForm.start_time}
            onChange={(e) => setWalkInForm(prev => ({ ...prev, start_time: e.target.value }))}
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
            <option value={1}>1 Jam</option>
            <option value={2}>2 Jam</option>
            <option value={3}>3 Jam</option>
          </select>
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
