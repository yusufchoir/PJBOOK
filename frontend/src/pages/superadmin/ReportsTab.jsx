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
  reportStartDate = '',
  setReportStartDate,
  reportEndDate = '',
  setReportEndDate,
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
  const formatIsoLocal = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const hasActiveFilter =
    Boolean(reportStartDate) ||
    Boolean(reportEndDate) ||
    reportFilterDay !== 'ALL' ||
    reportFilterMonth !== 'ALL' ||
    reportFilterYear !== 'ALL';

  const applyRange = (startStr, endStr) => {
    if (setReportStartDate) setReportStartDate(startStr);
    if (setReportEndDate) setReportEndDate(endStr);
    setReportFilterDay('ALL');
    setReportFilterMonth('ALL');
    setReportFilterYear('ALL');
  };

  const resetAllFilters = () => {
    if (setReportStartDate) setReportStartDate('');
    if (setReportEndDate) setReportEndDate('');
    setReportFilterDay('ALL');
    setReportFilterMonth('ALL');
    setReportFilterYear('ALL');
  };

  const handleCalendarDayClick = (fullDateStr) => {
    setReportFilterDay('ALL');
    setReportFilterMonth('ALL');
    setReportFilterYear('ALL');
    if (!reportStartDate || (reportStartDate && reportEndDate)) {
      if (setReportStartDate) setReportStartDate(fullDateStr);
      if (setReportEndDate) setReportEndDate('');
    } else if (fullDateStr < reportStartDate) {
      if (setReportStartDate) setReportStartDate(fullDateStr);
      if (setReportEndDate) setReportEndDate(reportStartDate);
    } else {
      if (setReportEndDate) setReportEndDate(fullDateStr);
    }
  };

  const normalizedRange = (() => {
    if (!reportStartDate && !reportEndDate) return { start: '', end: '' };
    const s = reportStartDate || reportEndDate;
    const e = reportEndDate || reportStartDate;
    return s <= e ? { start: s, end: e } : { start: e, end: s };
  })();

  const handlePrintReportPdf = () => {
    const esc = (val) => String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const periodeLabel = getActiveFilterLabel();
    const rowsHtml = detailedReportRows.length === 0
      ? `<tr><td colspan="6" style="padding:20px;text-align:center;color:#64748b;">Tidak ada data transaksi pada periode ${esc(periodeLabel)}.</td></tr>`
      : detailedReportRows.map((row) => `
        <tr>
          <td>
            <div style="font-weight:700;color:#0f172a;">${esc(row.customer_name)}</div>
            <div style="font-size:11px;color:#64748b;font-family:monospace;">${esc(row.booking_code)}</div>
          </td>
          <td style="white-space:nowrap;font-weight:600;">${esc(row.booking_date)}</td>
          <td style="font-weight:600;">${esc(row.court_name)}</td>
          <td><span class="cat-badge">${esc(row.category)}</span></td>
          <td>
            <div style="font-weight:600;">${esc(row.total_hours)} Jam</div>
            <div style="font-size:11px;color:#64748b;">(${esc(row.time_range)})</div>
          </td>
          <td style="font-weight:700;color:#0f766e;white-space:nowrap;">Rp ${Number(row.revenue || 0).toLocaleString('id-ID')}</td>
        </tr>
      `).join('');

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Transaksi - ${esc(periodeLabel)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-bottom: 14px;
      padding-bottom: 8px;
      border-bottom: 2px solid #0f2942;
    }
    .header h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #0f2942;
    }
    .header .meta {
      font-size: 12px;
      color: #475569;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    thead tr {
      border-bottom: 2px solid #cbd5e1;
      background: #f8fafc;
    }
    th {
      text-align: left;
      padding: 9px 8px;
      font-size: 11.5px;
      color: #475569;
      font-weight: 700;
    }
    td {
      padding: 9px 8px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .cat-badge {
      display: inline-block;
      background: #f0f9ff;
      color: #0284c7;
      border: 1px solid #bae6fd;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
    }
    tfoot tr {
      border-top: 2px solid #94a3b8;
      background: #f8fafc;
    }
    tfoot td {
      border-bottom: none;
      font-weight: 800;
      padding: 10px 8px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Laporan Transaksi</h1>
    <div class="meta">Periode: ${esc(periodeLabel)}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Nama Customer</th>
        <th>Tanggal</th>
        <th>Jenis Lapangan</th>
        <th>Kategori</th>
        <th>Total Jam Sewa</th>
        <th>Pendapatan</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
    <tfoot>
      <tr>
        <td>Total Keseluruhan (${detailedReportRows.length} Customer)</td>
        <td colspan="3" style="color:#475569;">Periode: ${esc(periodeLabel)}</td>
        <td>${totalFilteredHours} Jam</td>
        <td style="color:#0f766e;font-size:13.5px;">Rp ${Number(totalFilteredRevenue || 0).toLocaleString('id-ID')}</td>
      </tr>
    </tfoot>
  </table>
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

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }, 100);
  };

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
      {hasActiveFilter && (
        <button
          type="button"
          onClick={resetAllFilters}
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

      {/* POPUP KALENDER FILTER RENTANG TANGGAL (DARI — HINGGA) */}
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
            width: '360px',
            maxWidth: 'calc(100vw - 2rem)',
            background: '#ffffff',
            borderRadius: '16px',
            boxShadow: '0 20px 45px rgba(15, 23, 42, 0.24)',
            border: '1px solid #e2e8f0',
            padding: '1rem',
            zIndex: 90,
            color: '#0f172a'
          }}>
            {/* Input Rentang Tanggal: Dari Kapan Hingga Kapan */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginBottom: '0.75rem',
              padding: '0.65rem',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>
                  DARI TANGGAL
                </label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (setReportStartDate) setReportStartDate(val);
                    setReportFilterDay('ALL');
                    setReportFilterMonth('ALL');
                    setReportFilterYear('ALL');
                    if (val) {
                      const [y, m] = val.split('-').map(Number);
                      if (y && m) {
                        setCalViewYear(y);
                        setCalViewMonth(m - 1);
                      }
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '0.38rem 0.45rem',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: '#0f172a',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>
                  HINGGA TANGGAL
                </label>
                <input
                  type="date"
                  value={reportEndDate}
                  min={reportStartDate || undefined}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (setReportEndDate) setReportEndDate(val);
                    setReportFilterDay('ALL');
                    setReportFilterMonth('ALL');
                    setReportFilterYear('ALL');
                    if (val) {
                      const [y, m] = val.split('-').map(Number);
                      if (y && m) {
                        setCalViewYear(y);
                        setCalViewMonth(m - 1);
                      }
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '0.38rem 0.45rem',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: '#0f172a',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              <div style={{ gridColumn: '1 / -1', fontSize: '0.68rem', color: '#64748b' }}>
                {reportStartDate && !reportEndDate
                  ? 'Pilih tanggal selesai di kalender di bawah (atau klik Terapkan untuk 1 hari).'
                  : 'Klik tanggal mulai lalu tanggal selesai di kalender, atau isi langsung di atas.'}
              </div>
            </div>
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
                  {(() => {
                    const currentYr = new Date().getFullYear();
                    const bookingYears = (Array.isArray(allBookings) ? allBookings : [])
                      .map(b => parseInt(String(b?.booking_date || '').slice(0, 4), 10))
                      .filter(y => Number.isFinite(y) && y >= 2020 && y <= 2100);
                    const minYr = Math.min(2024, currentYr - 1, ...bookingYears, calViewYear);
                    const maxYr = Math.max(currentYr + 5, ...bookingYears, calViewYear);
                    const years = [];
                    for (let y = minYr; y <= maxYr; y++) years.push(y);
                    return years.map(yr => (
                      <option key={yr} value={yr}>{yr}</option>
                    ));
                  })()}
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

            {/* Tombol Mode Filter Cepat */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr 1fr',
              gap: '0.3rem',
              marginBottom: '0.75rem'
            }}>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const iso = formatIsoLocal(now);
                  setCalViewMonth(now.getMonth());
                  setCalViewYear(now.getFullYear());
                  applyRange(iso, iso);
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.3rem',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => {
                  const end = new Date();
                  const start = new Date();
                  start.setDate(end.getDate() - 6);
                  setCalViewMonth(end.getMonth());
                  setCalViewYear(end.getFullYear());
                  applyRange(formatIsoLocal(start), formatIsoLocal(end));
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.3rem',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => {
                  const lastDay = String(calDaysInMonth).padStart(2, '0');
                  applyRange(`${calViewYear}-${calMonthStr}-01`, `${calViewYear}-${calMonthStr}-${lastDay}`);
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.3rem',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#1e40af',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                1 Bln ({calMonthLabel.slice(0, 3)})
              </button>
              <button
                type="button"
                onClick={() => {
                  applyRange(`${calViewYear}-01-01`, `${calViewYear}-12-31`);
                  setReportFilterOpen(false);
                }}
                style={{
                  padding: '0.35rem 0.3rem',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f766e',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Thn {calViewYear}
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
                const isRangeBoundary =
                  fullDateStr === normalizedRange.start ||
                  fullDateStr === normalizedRange.end ||
                  (!normalizedRange.start &&
                    reportFilterDay === dayStr &&
                    reportFilterMonth === calMonthStr &&
                    reportFilterYear === String(calViewYear));
                const isInRange =
                  Boolean(normalizedRange.start && normalizedRange.end) &&
                  fullDateStr > normalizedRange.start &&
                  fullDateStr < normalizedRange.end;
                const hasBookingOnDate = allBookings.some(
                  b => String(b.booking_date || '').slice(0, 10) === fullDateStr && b.status !== 'CANCELLED' && b.status !== 'EXPIRED'
                );

                const defaultBg = isRangeBoundary
                  ? '#12233d'
                  : isInRange
                  ? '#dbeafe'
                  : hasBookingOnDate
                  ? '#f0fdf4'
                  : '#ffffff';

                return (
                  <button
                    key={dayStr}
                    type="button"
                    onClick={() => handleCalendarDayClick(fullDateStr)}
                    style={{
                      height: '36px',
                      borderRadius: isInRange ? '5px' : '9px',
                      border: isRangeBoundary ? '2px solid #12233d' : '1px solid transparent',
                      background: defaultBg,
                      color: isRangeBoundary ? '#ffffff' : isInRange ? '#1e40af' : '#0f172a',
                      fontWeight: isRangeBoundary || isInRange || hasBookingOnDate ? 800 : 600,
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
                      if (!isRangeBoundary && !isInRange) e.currentTarget.style.background = '#f1f5f9';
                    }}
                    onMouseLeave={(e) => {
                      if (!isRangeBoundary && !isInRange) e.currentTarget.style.background = defaultBg;
                    }}
                  >
                    <span>{dayNum}</span>
                    {hasBookingOnDate && (
                      <span style={{
                        width: '5px',
                        height: '5px',
                        borderRadius: '50%',
                        background: isRangeBoundary ? '#38bdf8' : '#10b981',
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
              gap: '0.5rem',
              fontSize: '0.7rem',
              color: '#64748b'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                <span>Ada transaksi</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    resetAllFilters();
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
                <button
                  type="button"
                  onClick={() => setReportFilterOpen(false)}
                  style={{
                    background: '#12233d',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '7px',
                    padding: '0.32rem 0.75rem',
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  Terapkan
                </button>
              </div>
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
        type="button"
        onClick={handlePrintReportPdf}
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
