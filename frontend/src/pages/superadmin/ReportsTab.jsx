import React from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Download, Filter, Grid, Printer } from 'lucide-react';

export default function ReportsTab({
  allBookings,
  loadingReport,
  reportFilterOpen,
  setReportFilterOpen,
  reportFilterDay,
  setReportFilterDay,
  reportFilterMonth,
  setReportFilterMonth,
  reportFilterYear,
  setReportFilterYear,
  calViewMonth,
  setCalViewMonth,
  calViewYear,
  setCalViewYear,
  calDaysInMonth,
  calFirstDayOfWeek,
  calMonthLabel,
  calMonthStr,
  fullMonthNames,
  getActiveFilterLabel,
  handlePrevCalMonth,
  handleNextCalMonth,
  handleExportFilteredCsv,
  detailedReportRows,
  totalFilteredHours,
  totalFilteredRevenue
}) {
  return (
<div style={{
  background: '#ffffff',
  borderRadius: '16px',
  padding: '1.5rem',
  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
}}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.85rem' }}>
    {/* Filter by Tanggal, Bulan, Tahun Menggunakan Icon Filter & Kalender Popup */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', position: 'relative' }}>
      <button
        type="button"
        onClick={() => setReportFilterOpen(prev => !prev)}
        title="Buka Kalender Filter Tanggal, Bulan & Tahun"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.52rem 0.95rem',
          borderRadius: '10px',
          border: '1px solid #12233d',
          background: reportFilterOpen ? '#12233d' : '#f8fafc',
          color: reportFilterOpen ? '#ffffff' : '#0f172a',
          fontSize: '0.8rem',
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: reportFilterOpen ? '0 4px 12px rgba(18, 35, 61, 0.2)' : 'none',
          transition: 'all 0.2s ease'
        }}
      >
        <Filter size={15} />
        <span>Filter Kalender</span>
        <ChevronDown size={14} style={{ transform: reportFilterOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {/* Badge Info Periode Filter yang Aktif (Klik juga membuka Kalender) */}
      <div
        onClick={() => setReportFilterOpen(prev => !prev)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.48rem 0.85rem',
          borderRadius: '10px',
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          color: '#1e40af',
          fontSize: '0.78rem',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        <Calendar size={14} />
        <span>Periode: {getActiveFilterLabel()}</span>
      </div>

      {/* Tombol Cepat Reset Filter */}
      {(reportFilterDay !== 'ALL' || reportFilterMonth !== 'ALL' || reportFilterYear !== 'ALL') && (
        <button
          type="button"
          onClick={() => {
            setReportFilterDay('ALL');
            setReportFilterMonth('ALL');
            setReportFilterYear('ALL');
          }}
          style={{
            padding: '0.45rem 0.75rem',
            borderRadius: '9px',
            border: '1px solid #fecaca',
            background: '#fef2f2',
            color: '#dc2626',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Reset Semua
        </button>
      )}

      {/* POPUP KALENDER FILTER TANGGAL, BULAN & TAHUN */}
      {reportFilterOpen && (
        <>
          {/* Backdrop klik luar untuk menutup kalender */}
          <div
            onClick={() => setReportFilterOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 80 }}
          />
          <div style={{
            position: 'absolute',
            top: '46px',
            left: 0,
            width: '335px',
            background: '#ffffff',
            borderRadius: '16px',
            boxShadow: '0 20px 45px rgba(15, 23, 42, 0.24)',
            border: '1px solid #e2e8f0',
            padding: '1rem',
            zIndex: 90,
            color: '#0f172a'
          }}>
            {/* Header Kalender: Navigasi Bulan & Tahun */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.8rem',
              gap: '0.4rem'
            }}>
              <button
                type="button"
                onClick={handlePrevCalMonth}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#0f172a'
                }}
              >
                <ChevronLeft size={16} />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: 1, justifyContent: 'center' }}>
                <select
                  value={calViewMonth}
                  onChange={(e) => {
                    const mIdx = Number(e.target.value);
                    setCalViewMonth(mIdx);
                    setReportFilterMonth(String(mIdx + 1).padStart(2, '0'));
                    setReportFilterYear(String(calViewYear));
                  }}
                  style={{
                    padding: '0.32rem 0.45rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    color: '#0f172a',
                    cursor: 'pointer'
                  }}
                >
                  {fullMonthNames.map((m, idx) => (
                    <option key={m.value} value={idx}>{m.label}</option>
                  ))}
                </select>

                <select
                  value={calViewYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    setCalViewYear(yr);
                    setReportFilterYear(String(yr));
                  }}
                  style={{
                    padding: '0.32rem 0.45rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    color: '#0f172a',
                    cursor: 'pointer'
                  }}
                >
                  {[2024, 2025, 2026, 2027].map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextCalMonth}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#0f172a'
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Tombol Mode Filter Cepat (Bulan Penuh / Tahun Penuh / Hari Ini) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '0.35rem',
              marginBottom: '0.75rem'
            }}>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalViewMonth(now.getMonth());
                  setCalViewYear(now.getFullYear());
                  setReportFilterDay(String(now.getDate()).padStart(2, '0'));
                  setReportFilterMonth(String(now.getMonth() + 1).padStart(2, '0'));
                  setReportFilterYear(String(now.getFullYear()));
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.4rem',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportFilterDay('ALL');
                  setReportFilterMonth(calMonthStr);
                  setReportFilterYear(String(calViewYear));
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.4rem',
                  borderRadius: '7px',
                  border: reportFilterDay === 'ALL' && reportFilterMonth === calMonthStr && reportFilterYear === String(calViewYear)
                    ? '1px solid #2563eb'
                    : '1px solid #cbd5e1',
                  background: reportFilterDay === 'ALL' && reportFilterMonth === calMonthStr && reportFilterYear === String(calViewYear)
                    ? '#dbeafe'
                    : '#f8fafc',
                  color: '#1e40af',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                1 Bulan ({calMonthLabel.slice(0, 3)})
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportFilterDay('ALL');
                  setReportFilterMonth('ALL');
                  setReportFilterYear(String(calViewYear));
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.4rem',
                  borderRadius: '7px',
                  border: reportFilterDay === 'ALL' && reportFilterMonth === 'ALL' && reportFilterYear === String(calViewYear)
                    ? '1px solid #0d9488'
                    : '1px solid #cbd5e1',
                  background: reportFilterDay === 'ALL' && reportFilterMonth === 'ALL' && reportFilterYear === String(calViewYear)
                    ? '#ccfbf1'
                    : '#f8fafc',
                  color: '#0f766e',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Tahun {calViewYear}
              </button>
            </div>

            {/* Nama Hari (Min - Sab) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              textAlign: 'center',
              marginBottom: '0.35rem'
            }}>
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(dName => (
                <div key={dName} style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', padding: '0.2rem 0' }}>
                  {dName}
                </div>
              ))}
            </div>

            {/* Grid Tanggal Kalender (1 - 31) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '0.22rem'
            }}>
              {/* Sel kosong sebelum tanggal 1 */}
              {Array.from({ length: calFirstDayOfWeek }, (_, idx) => (
                <div key={`empty-${idx}`} style={{ height: '36px' }} />
              ))}

              {/* Tanggal 1 s/d akhir bulan */}
              {Array.from({ length: calDaysInMonth }, (_, idx) => {
                const dayNum = idx + 1;
                const dayStr = String(dayNum).padStart(2, '0');
                const fullDateStr = `${calViewYear}-${calMonthStr}-${dayStr}`;
                const isSelectedDate =
                  reportFilterDay === dayStr &&
                  reportFilterMonth === calMonthStr &&
                  reportFilterYear === String(calViewYear);
                const hasBookingOnDate = allBookings.some(
                  b => b.booking_date === fullDateStr && b.status !== 'CANCELLED' && b.status !== 'EXPIRED'
                );

                return (
                  <button
                    key={dayStr}
                    type="button"
                    onClick={() => {
                      setReportFilterDay(dayStr);
                      setReportFilterMonth(calMonthStr);
                      setReportFilterYear(String(calViewYear));
                      setReportFilterOpen(false);
                    }}
                    style={{
                      height: '36px',
                      borderRadius: '9px',
                      border: isSelectedDate ? '2px solid #12233d' : '1px solid transparent',
                      background: isSelectedDate
                        ? '#12233d'
                        : hasBookingOnDate
                        ? '#f0fdf4'
                        : '#ffffff',
                      color: isSelectedDate ? '#ffffff' : '#0f172a',
                      fontWeight: isSelectedDate || hasBookingOnDate ? 800 : 600,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelectedDate) e.currentTarget.style.background = '#f1f5f9';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelectedDate) e.currentTarget.style.background = hasBookingOnDate ? '#f0fdf4' : '#ffffff';
                    }}
                  >
                    <span>{dayNum}</span>
                    {hasBookingOnDate && (
                      <span style={{
                        width: '5px',
                        height: '5px',
                        borderRadius: '50%',
                        background: isSelectedDate ? '#38bdf8' : '#10b981',
                        marginTop: '1px'
                      }} />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Keterangan & Tombol Footer Kalender */}
            <div style={{
              marginTop: '0.8rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.7rem',
              color: '#64748b'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                <span>Ada transaksi booking</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReportFilterDay('ALL');
                  setReportFilterMonth('ALL');
                  setReportFilterYear('ALL');
                  setReportFilterOpen(false);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#dc2626',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  cursor: 'pointer'
                }}
              >
                Semua Periode
              </button>
            </div>
          </div>
        </>
      )}
    </div>

    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <button
        onClick={handleExportFilteredCsv}
        style={{
          padding: '0.45rem 0.9rem',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f172a',
          fontSize: '0.8rem',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}
      >
        <Download size={14} /> Ekspor CSV / Excel
      </button>
      <button
        onClick={() => window.print()}
        style={{
          padding: '0.45rem 0.9rem',
          borderRadius: '8px',
          border: 'none',
          background: '#0f766e',
          color: '#ffffff',
          fontSize: '0.8rem',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}
      >
        <Printer size={14} /> Cetak PDF
      </button>
    </div>
  </div>

  {loadingReport ? (
    <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Memuat laporan...</div>
  ) : (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
            {['Nama Customer', 'Tanggal', 'Jenis Lapangan', 'Kategori', 'Total Jam Sewa', 'Pendapatan'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {detailedReportRows.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
                Tidak ada data transaksi customer pada periode <strong>{getActiveFilterLabel()}</strong>.
              </td>
            </tr>
          ) : (
            detailedReportRows.map(row => (
              <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '0.85rem 0.6rem' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.85rem' }}>
                    {row.customer_name}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.12rem', fontFamily: 'monospace' }}>
                    {row.booking_code}
                  </div>
                </td>
                <td style={{ padding: '0.85rem 0.6rem', fontWeight: 600, color: '#334155', fontSize: '0.83rem', whiteSpace: 'nowrap' }}>
                  {row.booking_date}
                </td>
                <td style={{ padding: '0.85rem 0.6rem', fontWeight: 600, color: '#1e293b', fontSize: '0.84rem' }}>
                  {row.court_name}
                </td>
                <td style={{ padding: '0.85rem 0.6rem', color: '#475569', fontSize: '0.82rem' }}>
                  <span style={{
                    background: '#f0f9ff',
                    color: '#0284c7',
                    border: '1px solid #bae6fd',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '999px',
                    fontSize: '0.73rem',
                    fontWeight: 700
                  }}>
                    {row.category}
                  </span>
                </td>
                <td style={{ padding: '0.85rem 0.6rem', color: '#334155', fontSize: '0.82rem', fontWeight: 600 }}>
                  <div>{row.total_hours} Jam</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
                    ({row.time_range})
                  </div>
                </td>
                <td style={{ padding: '0.85rem 0.6rem', fontWeight: 700, color: '#0f766e', fontSize: '0.86rem' }}>
                  Rp {row.revenue.toLocaleString('id-ID')}
                </td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr style={{ borderTop: '2px solid #cbd5e1', background: '#f8fafc' }}>
            <td style={{ padding: '0.85rem 0.6rem', fontWeight: 800, color: '#0f172a', fontSize: '0.84rem' }}>
              Total Keseluruhan ({detailedReportRows.length} Customer)
            </td>
            <td colSpan={3} style={{ padding: '0.85rem 0.6rem', fontWeight: 700, color: '#475569', fontSize: '0.82rem' }}>
              Periode: {getActiveFilterLabel()}
            </td>
            <td style={{ padding: '0.85rem 0.6rem', fontWeight: 800, color: '#0f172a', fontSize: '0.84rem' }}>
              {totalFilteredHours} Jam
            </td>
            <td style={{ padding: '0.85rem 0.6rem', fontWeight: 800, color: '#0f766e', fontSize: '0.92rem' }}>
              Rp {totalFilteredRevenue.toLocaleString('id-ID')}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )}
</div>
  );
}
