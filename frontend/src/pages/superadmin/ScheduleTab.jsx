import React, { useState, useEffect } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Filter, RefreshCw, Search, X, Printer } from 'lucide-react';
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
  const [approvingId, setApprovingId] = useState(null);
  const [popupTicket, setPopupTicket] = useState(null);
  const [loadingTicketId, setLoadingTicketId] = useState(null);

  useEffect(() => {
    if (!popupTicket) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPopupTicket(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [popupTicket]);

  const handleOpenTicketPopup = async (booking) => {
    setLoadingTicketId(booking.id);
    try {
      const detail = await api.getBookingById(booking.id);
      if (detail?.success && detail.data) {
        setPopupTicket(detail.data);
      } else {
        window.alert(detail?.message || 'Gagal memuat tiket QR & PIN.');
      }
    } catch (err) {
      window.alert('Gagal menghubungi server untuk memuat tiket.');
    } finally {
      setLoadingTicketId(null);
    }
  };

  const handlePrintPopupTicket = () => {
    if (!popupTicket) return;
    const esc = (val) => String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const qrImg = popupTicket.ticket?.qrDataUrl || '';
    const qrToken = popupTicket.ticket?.qr_token || '-';
    const pinCode = popupTicket.ticket?.pin_code || '';
    const bookingCode = popupTicket.booking_code || popupTicket.id || '-';
    const customerName = popupTicket.customer_name || '-';
    const courtName = popupTicket.court_name || '-';
    const bookingDate = String(popupTicket.booking_date || '').slice(0, 10);
    const startTime = String(popupTicket.start_time || '').slice(0, 5);
    const endTime = String(popupTicket.end_time || '').slice(0, 5);

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>E-Tiket QR Code Pintu - ${esc(bookingCode)}</title>
  <style>
    @page { margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; display: flex; justify-content: center; background: #fff; }
    .ticket { width: 320px; border: 2px dashed #94a3b8; border-radius: 14px; padding: 20px; text-align: center; }
    .title { font-size: 16px; font-weight: 800; margin: 0 0 12px; color: #0f172a; }
    .qr-box { display: inline-block; padding: 8px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff; margin-bottom: 10px; }
    .qr-box img { width: 190px; height: 190px; display: block; }
    .code-label { font-size: 11px; font-weight: 700; color: #64748b; letter-spacing: 0.05em; }
    .code-value { font-size: 16px; font-weight: 800; font-family: monospace; color: #0f766e; margin: 4px 0 12px; }
    .pin-value { font-size: 18px; font-weight: 800; font-family: monospace; letter-spacing: 0.18em; color: #0f2942; margin: 2px 0 12px; }
    .details { text-align: left; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 13px; line-height: 1.6; }
    .details div { margin-bottom: 4px; }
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

  const handleApprovePayment = async (booking) => {
    const confirmed = window.confirm(
      `Approve pembayaran untuk booking ${booking.booking_code || booking.id} atas nama ${booking.customer_name} (Rp ${Number(booking.total_price || 0).toLocaleString('id-ID')})?\n\nStatus akan berubah menjadi CONFIRMED dan Tiket QR & PIN langsung aktif.`
    );
    if (!confirmed) return;

    setApprovingId(booking.id);
    try {
      const res = await api.approveBookingPayment(booking.id);
      if (res.success) {
        if (loadAllData) await loadAllData();
      } else {
        window.alert(res.message || 'Gagal melakukan approval pembayaran.');
      }
    } catch (err) {
      window.alert('Terjadi kesalahan saat menyetujui pembayaran.');
    } finally {
      setApprovingId(null);
    }
  };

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
              <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 700 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'nowrap' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '6px',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    background: b.status === 'PENDING'
                      ? '#fef3c7'
                      : (b.status === 'CANCELLED' || b.status === 'EXPIRED')
                        ? '#fee2e2'
                        : '#d1fae5',
                    color: b.status === 'PENDING'
                      ? '#b45309'
                      : (b.status === 'CANCELLED' || b.status === 'EXPIRED')
                        ? '#dc2626'
                        : '#047857'
                  }}>
                    {b.status || 'CONFIRMED'}
                  </span>
                  {b.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={approvingId === b.id}
                      onClick={() => handleApprovePayment(b)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.28rem',
                        padding: '0.28rem 0.65rem',
                        borderRadius: '6px',
                        border: 'none',
                        background: approvingId === b.id ? '#94a3b8' : '#059669',
                        color: '#ffffff',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        cursor: approvingId === b.id ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 1px 3px rgba(5, 150, 105, 0.25)'
                      }}
                    >
                      <CheckCircle2 size={13} />
                      {approvingId === b.id ? 'Memproses...' : 'Approve Pembayaran'}
                    </button>
                  )}
                </div>
              </td>
              <td style={{ padding: '0.8rem 0.6rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'nowrap' }}>
                  <button
                    type="button"
                    disabled={loadingTicketId === b.id}
                    onClick={() => handleOpenTicketPopup(b)}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: loadingTicketId === b.id ? 'wait' : 'pointer'
                    }}
                  >
                    {loadingTicketId === b.id ? 'Memuat...' : 'Tiket QR & PIN'}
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

  {/* POPUP TIKET QR & PIN (Tutup via tombol X, klik luar, atau tombol ESC) */}
  {popupTicket && (
    <div
      onClick={() => setPopupTicket(null)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 180,
        padding: '1rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          maxWidth: '400px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.35rem',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.35)',
          color: '#0f172a'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
            E-Tiket QR Code &amp; PIN
          </h3>
          <button
            type="button"
            onClick={() => setPopupTicket(null)}
            aria-label="Tutup popup tiket"
            title="Tutup (ESC)"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{
          background: '#f8fafc',
          border: '2px dashed #cbd5e1',
          borderRadius: '14px',
          padding: '1.2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.9rem'
        }}>
          {popupTicket.ticket?.qrDataUrl ? (
            <img
              src={popupTicket.ticket.qrDataUrl}
              alt="QR Code"
              style={{ width: '175px', height: '175px', background: '#ffffff', padding: '8px', borderRadius: '12px', border: '1px solid #e2e8f0' }}
            />
          ) : (
            <div style={{ padding: '1rem', fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>
              Tiket belum diterbitkan (status pembayaran: <strong>{popupTicket.status}</strong>).
            </div>
          )}

          {popupTicket.ticket && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>KODE AKSES QR</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, fontFamily: 'monospace', color: '#0f766e', marginTop: '0.15rem' }}>
                {popupTicket.ticket.qr_token}
              </div>
              {popupTicket.ticket.pin_code && (
                <div style={{ marginTop: '0.45rem' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>PIN PINTU (6 DIGIT)</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'monospace', letterSpacing: '0.18em', color: '#0f2942' }}>
                    {popupTicket.ticket.pin_code}
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ width: '100%', fontSize: '0.82rem', color: '#334155', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div>Kode Booking: <strong style={{ fontFamily: 'monospace' }}>{popupTicket.booking_code || popupTicket.id}</strong></div>
            <div>Pelanggan: <strong>{popupTicket.customer_name}</strong></div>
            <div>Fasilitas: <strong>{popupTicket.court_name}</strong></div>
            <div>Waktu: <strong>{String(popupTicket.booking_date || '').slice(0, 10)} ({String(popupTicket.start_time || '').slice(0, 5)} - {String(popupTicket.end_time || '').slice(0, 5)})</strong></div>
          </div>

          <div style={{ width: '100%', display: 'flex', gap: '0.5rem' }}>
            {popupTicket.ticket && (
              <button
                type="button"
                onClick={handlePrintPopupTicket}
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#0f766e',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Printer size={15} /> Cetak Tiket
              </button>
            )}
            <button
              type="button"
              onClick={() => setPopupTicket(null)}
              style={{
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  )}
</div>
  );
}
