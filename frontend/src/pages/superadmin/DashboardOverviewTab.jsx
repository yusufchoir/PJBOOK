import React from 'react';
import { Calendar, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, CreditCard, Grid } from 'lucide-react';
import { api } from '../../services/api';

export default function DashboardOverviewTab({
  activeBookingsCount,
  totalRevenueAmount,
  categoriesSummary,
  courts,
  allBookings,
  formattedDateLabel,
  timelineHours,
  getBookingAtHour,
  isBookingStartHour,
  scheduleDate,
  setScheduleDate,
  shiftScheduleDate,
  scheduleCalOpen,
  setScheduleCalOpen,
  schedCalMonth,
  schedCalYear,
  setSchedCalMonth,
  setSchedCalYear,
  schedDaysInMonth,
  schedFirstDayOfWeek,
  schedMonthStr,
  handlePrevSchedMonth,
  handleNextSchedMonth,
  fullMonthNames,
  courtRevenueBars,
  maxCourtRevenue,
  monthlyRevenueBars,
  maxMonthlyRevenue,
  totalYearlyRevenue,
  activeChartYear,
  setActiveTab,
  setWalkInForm,
  setWalkInSuccessTicket,
  setReportFilterDay,
  setReportFilterMonth,
  setReportFilterYear
}) {
  return (
<>
  {/* ROW 1: 3 INTERACTIVE WHITE KPI CARDS DI BAWAH HEADER BIRU (HANYA TAMPIL DI MENU DASHBOARD) */}
  <div style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.15rem'
  }}>
    {/* Card 1: Total Booking Aktif -> Klik menampilkan Daftar Booking Aktif */}
    <div
      onClick={() => setActiveTab('jadwal-saya')}
      title="Klik untuk melihat daftar lengkap Total Booking Aktif"
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '1.2rem 1.35rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        transition: 'all 0.18s ease'
      }}
    >
      <div>
        <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>
          Total Booking Aktif
        </div>
        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
          {activeBookingsCount}
        </div>
        <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#0d9488', marginTop: '0.25rem' }}>
          Klik lihat data ➔
        </div>
      </div>
      <div style={{
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        background: '#e6f8f3',
        color: '#0d9488',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Calendar size={22} />
      </div>
    </div>

    {/* Card 2: Pendapatan Bulan Ini -> Klik menampilkan Laporan Rincian Pendapatan */}
    <div
      onClick={() => setActiveTab('laporan')}
      title="Klik untuk melihat rincian Pendapatan Bulan Ini"
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '1.2rem 1.35rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        transition: 'all 0.18s ease'
      }}
    >
      <div>
        <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>
          Pendapatan Bulan Ini
        </div>
        <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}>
          Rp {totalRevenueAmount.toLocaleString('id-ID')}
        </div>
        <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#d97706', marginTop: '0.25rem' }}>
          Klik lihat rincian ➔
        </div>
      </div>
      <div style={{
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        background: '#fef3c7',
        color: '#d97706',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <CreditCard size={22} />
      </div>
    </div>

    {/* Card 3: Fasilitas Tersedia -> Klik menampilkan Daftar Fasilitas Lapangan */}
    <div
      onClick={() => setActiveTab('fasilitas')}
      title="Klik untuk melihat data Fasilitas Tersedia"
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '1.2rem 1.35rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        cursor: 'pointer',
        transition: 'all 0.18s ease'
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>
          Fasilitas Tersedia
        </div>
        <div style={{
          fontSize: '1.05rem',
          fontWeight: 800,
          color: '#0f172a',
          marginTop: '0.4rem',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {categoriesSummary}
        </div>
        <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#0284c7', marginTop: '0.25rem' }}>
          Klik lihat fasilitas ➔
        </div>
      </div>
      <div style={{
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        background: '#e0f2fe',
        color: '#0284c7',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        <Grid size={22} />
      </div>
    </div>
  </div>

  {/* ROW 2: Jadwal Booking Hari Ini (Left) + Ringkasan Pendapatan (Right) */}
  <div style={{
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.85fr) minmax(300px, 1fr)',
    gap: '1.25rem'
  }}>
    {/* LEFT CARD: Jadwal Booking Hari Ini */}
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.4rem',
      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1rem'
      }}>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
          Jadwal Booking Hari Ini
        </h2>
        <button
          onClick={() => setActiveTab('booking-baru')}
          style={{
            background: '#0f766e',
            color: '#ffffff',
            border: 'none',
            padding: '0.42rem 0.95rem',
            borderRadius: '8px',
            fontSize: '0.78rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Available Slots
        </button>
      </div>

      {/* Date Navigator Bar (Klik Tanggal untuk Membuka Popup Kalender) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.45rem 0.5rem',
        marginBottom: '0.85rem',
        borderBottom: '1px solid #f1f5f9',
        position: 'relative'
      }}>
        <button
          type="button"
          onClick={() => shiftScheduleDate(-1)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            padding: '0.25rem'
          }}
        >
          <ChevronLeft size={18} />
        </button>

        {/* Tombol Tanggal Interaktif -> Klik Muncul Popup Kalender */}
        <button
          type="button"
          onClick={() => {
            const dObj = new Date(`${scheduleDate}T12:00:00`);
            if (!isNaN(dObj.getTime())) {
              setSchedCalMonth(dObj.getMonth());
              setSchedCalYear(dObj.getFullYear());
            }
            setScheduleCalOpen(prev => !prev);
          }}
          title="Klik untuk membuka kalender dan memilih tanggal jadwal"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: scheduleCalOpen ? '#eff6ff' : 'transparent',
            border: scheduleCalOpen ? '1px solid #bfdbfe' : '1px solid transparent',
            borderRadius: '10px',
            padding: '0.35rem 0.85rem',
            fontSize: '0.88rem',
            fontWeight: 700,
            color: scheduleCalOpen ? '#1d4ed8' : '#1e293b',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            if (!scheduleCalOpen) e.currentTarget.style.background = '#f8fafc';
          }}
          onMouseLeave={(e) => {
            if (!scheduleCalOpen) e.currentTarget.style.background = 'transparent';
          }}
        >
          <Calendar size={15} style={{ color: '#0284c7' }} />
          <span>{formattedDateLabel}</span>
          <ChevronDown size={14} style={{ color: '#64748b', transform: scheduleCalOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
        </button>

        <button
          type="button"
          onClick={() => shiftScheduleDate(1)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            padding: '0.25rem'
          }}
        >
          <ChevronRight size={18} />
        </button>

        {/* POPUP KALENDER UNTUK MENENTUKAN TANGGAL JADWAL */}
        {scheduleCalOpen && (
          <>
            <div
              onClick={() => setScheduleCalOpen(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 80 }}
            />
            <div style={{
              position: 'absolute',
              top: '44px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '325px',
              maxWidth: '92vw',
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
                marginBottom: '0.75rem',
                gap: '0.35rem'
              }}>
                <button
                  type="button"
                  onClick={handlePrevSchedMonth}
                  style={{
                    width: '28px',
                    height: '28px',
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
                  <ChevronLeft size={15} />
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: 1, justifyContent: 'center' }}>
                  <select
                    value={schedCalMonth}
                    onChange={(e) => setSchedCalMonth(Number(e.target.value))}
                    style={{
                      padding: '0.3rem 0.45rem',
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
                    value={schedCalYear}
                    onChange={(e) => setSchedCalYear(Number(e.target.value))}
                    style={{
                      padding: '0.3rem 0.45rem',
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
                      const minYr = Math.min(2024, currentYr - 1, ...bookingYears, schedCalYear);
                      const maxYr = Math.max(currentYr + 5, ...bookingYears, schedCalYear);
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
                  onClick={handleNextSchedMonth}
                  style={{
                    width: '28px',
                    height: '28px',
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
                  <ChevronRight size={15} />
                </button>
              </div>

              {/* Nama Hari (Min - Sab) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                textAlign: 'center',
                marginBottom: '0.3rem'
              }}>
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(dName => (
                  <div key={dName} style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', padding: '0.18rem 0' }}>
                    {dName}
                  </div>
                ))}
              </div>

              {/* Grid Tanggal Kalender (1 - 31) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: '0.2rem'
              }}>
                {Array.from({ length: schedFirstDayOfWeek }, (_, idx) => (
                  <div key={`empty-sched-${idx}`} style={{ height: '34px' }} />
                ))}

                {Array.from({ length: schedDaysInMonth }, (_, idx) => {
                  const dayNum = idx + 1;
                  const dayStr = String(dayNum).padStart(2, '0');
                  const fullDateStr = `${schedCalYear}-${schedMonthStr}-${dayStr}`;
                  const isSelected = scheduleDate === fullDateStr;
                  const hasBookingOnDate = allBookings.some(
                    b => b.booking_date === fullDateStr && b.status !== 'CANCELLED' && b.status !== 'EXPIRED'
                  );

                  return (
                    <button
                      key={dayStr}
                      type="button"
                      onClick={() => {
                        setScheduleDate(fullDateStr);
                        setScheduleCalOpen(false);
                      }}
                      style={{
                        height: '34px',
                        borderRadius: '8px',
                        border: isSelected ? '2px solid #0284c7' : '1px solid transparent',
                        background: isSelected
                          ? 'linear-gradient(135deg, #0284c7, #0d9488)'
                          : hasBookingOnDate
                          ? '#f0fdf4'
                          : '#ffffff',
                        color: isSelected ? '#ffffff' : '#0f172a',
                        fontWeight: isSelected || hasBookingOnDate ? 800 : 600,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) e.currentTarget.style.background = '#e0f2fe';
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) e.currentTarget.style.background = hasBookingOnDate ? '#f0fdf4' : '#ffffff';
                      }}
                    >
                      <span>{dayNum}</span>
                      {hasBookingOnDate && (
                        <span style={{
                          width: '5px',
                          height: '5px',
                          borderRadius: '50%',
                          background: isSelected ? '#ffffff' : '#10b981',
                          marginTop: '1px'
                        }} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Footer Kalender: Pintasan Hari Ini */}
              <div style={{
                marginTop: '0.75rem',
                paddingTop: '0.6rem',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.7rem',
                color: '#64748b'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                  <span>Ada jadwal terisi</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    setScheduleDate(todayStr);
                    setScheduleCalOpen(false);
                  }}
                  style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    color: '#1d4ed8',
                    borderRadius: '6px',
                    padding: '0.22rem 0.55rem',
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    cursor: 'pointer'
                  }}
                >
                  Hari Ini
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Timeline Slot Matrix */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '4px 6px' }}>
          <thead>
            <tr>
              <th style={{
                textAlign: 'left',
                fontSize: '0.74rem',
                fontWeight: 600,
                color: '#64748b',
                padding: '0.35rem 0.5rem',
                minWidth: '135px'
              }}>
                Facilities
              </th>
              {timelineHours.map(h => (
                <th key={h} style={{
                  textAlign: 'center',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: '#64748b',
                  padding: '0.35rem 0.15rem',
                  minWidth: '44px'
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {courts.map(court => {
              let skipUntilIndex = -1;
              return (
                <tr key={court.id}>
                  <td style={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: '#1e293b',
                    padding: '0.35rem 0.5rem',
                    lineHeight: 1.25
                  }}>
                    {court.name.split('(')[0].trim()}
                    <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 400 }}>
                      {court.code}
                    </div>
                  </td>

                  {timelineHours.map((hourStr, idx) => {
                    if (idx < skipUntilIndex) return null;

                    const booking = getBookingAtHour(court.id, hourStr);
                    if (booking && isBookingStartHour(booking, hourStr)) {
                      const span = Math.max(1, Math.min(Number(booking.duration_hours) || 2, timelineHours.length - idx));
                      skipUntilIndex = idx + span;
                      return (
                        <td
                          key={hourStr}
                          colSpan={span}
                          onClick={async () => {
                            const detail = await api.getBookingById(booking.id);
                            if (detail.success) {
                              setWalkInSuccessTicket(detail.data);
                              setActiveTab('booking-baru');
                            }
                          }}
                          title={`Klik untuk lihat PIN Pintu: ${booking.customer_name}`}
                          style={{
                            background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                            color: '#ffffff',
                            borderRadius: '8px',
                            padding: '0.4rem 0.55rem',
                            fontSize: '0.7rem',
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(37, 99, 235, 0.28)'
                          }}
                        >
                          <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {booking.customer_name}
                          </div>
                          <div style={{ fontSize: '0.64rem', opacity: 0.9 }}>
                            {booking.start_time.slice(0,5)}-{booking.end_time.slice(0,5)}
                          </div>
                        </td>
                      );
                    }

                    if (booking) {
                      return (
                        <td
                          key={hourStr}
                          style={{
                            background: '#3b82f6',
                            color: '#fff',
                            borderRadius: '8px',
                            height: '42px'
                          }}
                        />
                      );
                    }

                    return (
                      <td
                        key={hourStr}
                        onClick={() => {
                          setWalkInForm(prev => ({
                            ...prev,
                            court_id: court.id,
                            booking_date: scheduleDate,
                            start_time: hourStr
                          }));
                          setActiveTab('booking-baru');
                        }}
                        title={`Kosong (${court.name} - ${hourStr}) • Klik untuk Booking`}
                        style={{
                          background: idx % 2 === 0 ? '#f8fafc' : '#f0f9ff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          height: '42px',
                          cursor: 'pointer',
                          transition: 'all 0.15s'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#e0f2fe'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = idx % 2 === 0 ? '#f8fafc' : '#f0f9ff'; }}
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

    {/* RIGHT CARD: Diagram Batang Pendapatan Berdasarkan Lapangan (Sinkron dengan Menu Laporan) */}
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.4rem',
      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between'
    }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Ringkasan Pendapatan
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('laporan')}
            style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#0f766e',
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '0.22rem 0.55rem',
              borderRadius: '999px',
              cursor: 'pointer'
            }}
          >
            Data Menu Laporan ➔
          </button>
        </div>
        <div style={{
          display: 'inline-block',
          fontSize: '0.78rem',
          fontWeight: 600,
          color: '#0f766e',
          borderBottom: '2px solid #0d9488',
          paddingBottom: '0.35rem',
          marginTop: '0.45rem'
        }}>
          Diagram Batang Pendapatan Berdasarkan Jenis Lapangan
        </div>
      </div>

      {/* DIAGRAM BATANG 1: PENDAPATAN BERDASARKAN LAPANGAN (DATA MENU LAPORAN) */}
      <div style={{ marginTop: '1rem' }}>
        <div style={{
          height: '195px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-around',
          gap: '0.65rem',
          padding: '1.5rem 0.5rem 0.5rem',
          borderBottom: '2px solid #e2e8f0',
          background: 'linear-gradient(to bottom, #f8fafc 1px, transparent 1px)',
          backgroundSize: '100% 38px'
        }}>
          {courtRevenueBars.map((bar) => {
            const isZero = bar.revenue <= 0;
            const heightPct = isZero ? 4 : Math.max(18, Math.round((bar.revenue / maxCourtRevenue) * 100));
            return (
              <div
                key={bar.id}
                onClick={() => setActiveTab('laporan')}
                style={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '0.35rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: isZero ? '#94a3b8' : '#0f172a',
                  whiteSpace: 'nowrap'
                }}>
                  {isZero ? 'Rp 0' : `Rp ${(bar.revenue / 1000).toFixed(0)}rb`}
                </div>
                <div
                  title={`${bar.name} (${bar.category}): Rp ${bar.revenue.toLocaleString('id-ID')} (${bar.sessions || 0} Sesi)`}
                  style={{
                    width: '100%',
                    maxWidth: '42px',
                    height: `${heightPct}%`,
                    background: isZero ? '#cbd5e1' : bar.color,
                    opacity: isZero ? 0.55 : 1,
                    borderRadius: '8px 8px 3px 3px',
                    boxShadow: isZero ? 'none' : '0 4px 10px rgba(15, 23, 42, 0.12)',
                    transition: 'height 0.3s ease'
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels (Nama & Jenis Lapangan) */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-around',
          gap: '0.4rem',
          marginTop: '0.55rem'
        }}>
          {courtRevenueBars.map((bar) => (
            <div
              key={bar.id}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: '0.7rem',
                fontWeight: 600,
                color: '#475569',
                lineHeight: 1.2
              }}
            >
              <div>{bar.shortName}</div>
              <div style={{ fontSize: '0.6rem', color: '#94a3b8', fontWeight: 500 }}>
                {bar.category}
              </div>
            </div>
          ))}
        </div>

        {/* Legend Rincian Lapangan */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.6rem 0.9rem',
          fontSize: '0.7rem',
          color: '#475569',
          marginTop: '0.85rem',
          paddingTop: '0.65rem',
          borderTop: '1px solid #f1f5f9'
        }}>
          {courtRevenueBars.map((bar) => (
            <span key={bar.id} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: bar.color }}></span>
              {bar.shortName}
            </span>
          ))}
        </div>
      </div>
    </div>
  </div>

  {/* =================================================================
      ROW 2B: DIAGRAM BATANG PENDAPATAN KESELURUHAN LAPANGAN DI TIAP BULAN
      ================================================================= */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.45rem 1.6rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '1rem',
      marginBottom: '1.15rem'
    }}>
      <div>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
          Diagram Batang Pendapatan Keseluruhan Lapangan di Tiap Bulan ({activeChartYear})
        </h2>
        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
          Rekap akumulasi pendapatan per bulan dari data Menu Laporan (klik batang bulan untuk melihat rincian di Menu Laporan).
        </div>
      </div>

      <div
        onClick={() => setActiveTab('laporan')}
        style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '10px',
          padding: '0.5rem 0.95rem',
          textAlign: 'right',
          cursor: 'pointer'
        }}
      >
        <div style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 600 }}>
          TOTAL AKUMULASI LAPORAN ({activeChartYear})
        </div>
        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#15803d' }}>
          Rp {totalYearlyRevenue.toLocaleString('id-ID')}
        </div>
      </div>
    </div>

    {/* Vertical Bar Chart 12 Bulan (Jan - Des) dari Data Laporan */}
    <div style={{
      height: '220px',
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: '0.65rem',
      padding: '1.75rem 0.75rem 0.5rem',
      borderBottom: '2px solid #e2e8f0',
      background: 'linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)',
      backgroundSize: '100% 42px'
    }}>
      {monthlyRevenueBars.map((item) => {
        const isZero = item.revenue <= 0;
        const heightPct = isZero ? 4 : Math.max(18, Math.round((item.revenue / maxMonthlyRevenue) * 100));
        const formattedValue = isZero
          ? 'Rp 0'
          : item.revenue >= 1000000
          ? `Rp ${(item.revenue / 1000000).toFixed(1)}jt`
          : `Rp ${(item.revenue / 1000).toFixed(0)}rb`;

        return (
          <div
            key={item.month}
            onClick={() => {
              setReportFilterDay('ALL');
              setReportFilterMonth(item.monthCode);
              setReportFilterYear(activeChartYear);
              setActiveTab('laporan');
            }}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.4rem',
              cursor: 'pointer'
            }}
          >
            <div style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: isZero ? '#94a3b8' : item.isCurrent ? '#0f766e' : '#0f172a',
              whiteSpace: 'nowrap'
            }}>
              {formattedValue}
            </div>
            <div
              title={`Bulan ${item.month} ${activeChartYear}: Rp ${item.revenue.toLocaleString('id-ID')} (${item.sessions} Sesi) • Klik untuk buka Laporan`}
              style={{
                width: '100%',
                maxWidth: '48px',
                height: `${heightPct}%`,
                background: isZero
                  ? '#cbd5e1'
                  : item.isCurrent
                  ? 'linear-gradient(180deg, #0d9488 0%, #0f766e 100%)'
                  : 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)',
                opacity: isZero ? 0.55 : 1,
                borderRadius: '8px 8px 3px 3px',
                boxShadow: isZero
                  ? 'none'
                  : item.isCurrent
                  ? '0 4px 12px rgba(13, 148, 136, 0.32)'
                  : '0 3px 8px rgba(29, 78, 216, 0.18)',
                transition: 'height 0.3s ease'
              }}
            />
          </div>
        );
      })}
    </div>

    {/* X-Axis Labels (Jan - Des) */}
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      gap: '0.65rem',
      padding: '0.55rem 0.75rem 0'
    }}>
      {monthlyRevenueBars.map((item) => (
        <div
          key={item.month}
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: '0.76rem',
            fontWeight: item.revenue > 0 || item.isCurrent ? 800 : 600,
            color: item.revenue > 0 ? '#0f766e' : '#475569'
          }}
        >
          <div>{item.month}</div>
          <div style={{ fontSize: '0.6rem', color: '#94a3b8', fontWeight: 500 }}>
            {item.sessions} Sesi
          </div>
        </div>
      ))}
    </div>
  </div>

  {/* ROW 3: Booking Mendatang (Left) + Aktivitas Terbaru (Right) */}
  <div style={{
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.85fr) minmax(300px, 1fr)',
    gap: '1.25rem'
  }}>
    {/* LEFT CARD: Booking Mendatang */}
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.4rem',
      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
    }}>
      <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
        Booking Mendatang
      </h2>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
              {['ID', 'Nama Pemesanan', 'Fasilitas', 'Tanggal', 'Waktu', 'Status'].map(col => (
                <th key={col} style={{
                  textAlign: 'left',
                  padding: '0.65rem 0.5rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#64748b'
                }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allBookings.slice(0, 6).map(b => (
              <tr
                key={b.id}
                onClick={async () => {
                  const detail = await api.getBookingById(b.id);
                  if (detail.success) {
                    setWalkInSuccessTicket(detail.data);
                    setActiveTab('booking-baru');
                  }
                }}
                style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
              >
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                  #{b.id.slice(-5)}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a' }}>
                  {b.customer_name}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.82rem', color: '#475569' }}>
                  {b.court_name.split('(')[0].replace('Lapangan ', '')}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.82rem', color: '#475569' }}>
                  {new Date(`${b.booking_date}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.82rem', color: '#475569' }}>
                  {b.start_time.slice(0,5)} - {b.end_time.slice(0,5)}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.82rem', fontWeight: 700, color: '#10b981' }}>
                  {b.status === 'CONFIRMED' || b.status === 'COMPLETED' ? 'Lunas' : b.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* RIGHT CARD: Aktivitas Terbaru */}
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.4rem',
      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
    }}>
      <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
        Aktivitas Terbaru
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {allBookings.slice(0, 4).map((b, idx) => (
          <div
            key={b.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              paddingBottom: '0.85rem',
              borderBottom: idx < 3 ? '1px solid #f1f5f9' : 'none'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: idx % 2 === 0 ? '#e0f2fe' : '#dcfce7',
                color: idx % 2 === 0 ? '#0284c7' : '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {idx % 2 === 0 ? <CreditCard size={17} /> : <CheckSquare size={17} />}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {idx % 2 === 0
                    ? `Pembayaran diterima dari ${b.customer_name}`
                    : `Booking baru dibuat oleh ${b.customer_name}`}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.1rem' }}>
                  {b.court_name.split('(')[0].replace('Lapangan ', '')}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                Rp {(Number(b.total_price) / 1000).toFixed(0)}rb
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                {(idx + 1) * 5}m lalu
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
</>
  );
}
