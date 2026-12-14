import React from 'react';
import { ChevronLeft, ChevronRight, Filter, RefreshCw, Search } from 'lucide-react';
import { api } from '../../services/api';

export default function ScheduleTab({
  safeBookings,
  dateBookings,
  displayedScheduleBookings,
  scheduleDate,
  setScheduleDate,
  scheduleFilterMode,
  setScheduleFilterMode,
  scheduleSearchQuery,
  setScheduleSearchQuery,
  shiftScheduleDate,
  loadAllData,
  setWalkInSuccessTicket,
  setActiveTab,
  handleDeleteBooking
}) {
  return (
<div style={{
  background: '#ffffff',
  borderRadius: '16px',
  padding: '1.5rem',
  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
}}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          Data Reservasi Meeting Room
        </h2>
        <span style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          background: '#e0f2fe',
          color: '#0284c7',
          padding: '2px 8px',
          borderRadius: '6px'
        }}>
          {displayedScheduleBookings.length} Reservasi
        </span>
      </div>
      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
        Daftar seluruh pemesanan Meeting Room yang aktif di sistem (sinkron dengan Admin Kasir & MySQL).
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
      {/* MODE PILLS */}
      <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '10px', gap: '3px' }}>
        <button
          type="button"
          onClick={() => setScheduleFilterMode('ALL')}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '8px',
            border: 'none',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: scheduleFilterMode === 'ALL' ? '#0f766e' : 'transparent',
            color: scheduleFilterMode === 'ALL' ? '#ffffff' : '#64748b',
            transition: 'all 0.15s ease'
          }}
        >
          Semua Jadwal ({safeBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setScheduleFilterMode('DATE')}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '8px',
            border: 'none',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: scheduleFilterMode === 'DATE' ? '#0f766e' : 'transparent',
            color: scheduleFilterMode === 'DATE' ? '#ffffff' : '#64748b',
            transition: 'all 0.15s ease'
          }}
        >
          Filter Tanggal ({(dateBookings || []).length})
        </button>
      </div>

      <button
        onClick={() => loadAllData()}
        title="Segarkan data dari database MySQL"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          padding: '0.42rem 0.75rem',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f766e',
          fontSize: '0.78rem',
          fontWeight: 600,
          cursor: 'pointer'
        }}
      >
        <RefreshCw size={14} /> Refresh
      </button>

      <button
        onClick={() => setActiveTab('dashboard')}
        style={{
          padding: '0.42rem 0.85rem',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          background: '#f8fafc',
          color: '#0f172a',
          fontSize: '0.78rem',
          fontWeight: 600,
          cursor: 'pointer'
        }}
      >
        ← Dashboard
      </button>
    </div>
  </div>

  {/* FILTER TOOLBAR: DATE CONTROLS & SEARCH */}
  <div style={{
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: '#f8fafc',
    padding: '0.85rem 1rem',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    marginBottom: '1.25rem'
  }}>
    {/* DATE PICKER & QUICK BUTTONS */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginRight: '0.2rem' }}>Tanggal:</span>
      <button
        type="button"
        title="Hari Sebelumnya"
        onClick={() => shiftScheduleDate(-1)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '32px',
          height: '32px',
          borderRadius: '7px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          cursor: 'pointer',
          color: '#334155'
        }}
      >
        <ChevronLeft size={16} />
      </button>
      <input
        type="date"
        value={scheduleDate}
        onChange={(e) => {
          setScheduleDate(e.target.value);
          setScheduleFilterMode('DATE');
        }}
        style={{
          padding: '0.42rem 0.65rem',
          borderRadius: '7px',
          border: '1px solid #cbd5e1',
          fontSize: '0.82rem',
          fontWeight: 600,
          color: '#0f172a',
          background: '#ffffff'
        }}
      />
      <button
        type="button"
        title="Hari Berikutnya"
        onClick={() => shiftScheduleDate(1)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '32px',
          height: '32px',
          borderRadius: '7px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          cursor: 'pointer',
          color: '#334155'
        }}
      >
        <ChevronRight size={16} />
      </button>
      <button
        type="button"
        onClick={() => {
          setScheduleDate(new Date().toISOString().split('T')[0]);
          setScheduleFilterMode('DATE');
        }}
        style={{
          padding: '0.42rem 0.75rem',
          borderRadius: '7px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          fontSize: '0.78rem',
          fontWeight: 600,
          cursor: 'pointer',
          color: '#0f766e'
        }}
      >
        Hari Ini
      </button>
    </div>

    {/* SEARCH BAR */}
    <div style={{ position: 'relative', minWidth: '240px', flex: '1', maxWidth: '360px' }}>
      <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
      <input
        type="text"
        placeholder="Cari nama, ID, fasilitas, atau tanggal..."
        value={scheduleSearchQuery}
        onChange={(e) => setScheduleSearchQuery(e.target.value)}
        style={{
          width: '100%',
          padding: '0.45rem 0.75rem 0.45rem 2.1rem',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          fontSize: '0.82rem',
          background: '#ffffff'
        }}
      />
    </div>
  </div>

  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#f8fafc' }}>
          {['Tanggal', 'ID Booking', 'Nama Pelanggan', 'Fasilitas', 'Jam Sesi', 'Sumber', 'Total', 'Status', 'Aksi'].map(h => (
            <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#475569', fontWeight: 700 }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {displayedScheduleBookings.length === 0 ? (
          <tr>
            <td colSpan={9} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.84rem' }}>
              {scheduleFilterMode === 'DATE'
                ? `Belum ada jadwal booking pada tanggal ${scheduleDate}. Silakan klik tab "Semua Jadwal" atau ganti tanggal.`
                : 'Tidak ada booking yang sesuai dengan pencarian.'}
            </td>
          </tr>
        ) : (
          displayedScheduleBookings.map(b => (
            <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
                📅 {b.booking_date}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
                {b.booking_code || b.id}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                {b.customer_name}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.82rem', color: '#475569' }}>
                {b.court_name}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.82rem', fontWeight: 600, color: '#2563eb' }}>
                {String(b.start_time || '').slice(0,5)} - {String(b.end_time || '').slice(0,5)}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.78rem', color: '#64748b' }}>
                {b.booking_source || 'ONLINE'}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                Rp {Number(b.total_price || 0).toLocaleString('id-ID')}
              </td>
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#10b981' }}>
                {b.status || 'Lunas'}
              </td>
              <td style={{ padding: '0.8rem 0.6rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'nowrap' }}>
                  <button
                    onClick={async () => {
                      const detail = await api.getBookingById(b.id);
                      if (detail.success) {
                        setWalkInSuccessTicket(detail.data);
                        setActiveTab('booking-baru');
                      }
                    }}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Tiket QR &amp; PIN
                  </button>
                  {handleDeleteBooking && (
                    <button
                      onClick={() => handleDeleteBooking(b)}
                      style={{
                        padding: '0.35rem 0.7rem',
                        borderRadius: '6px',
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: '#dc2626',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
</div>
  );
}
