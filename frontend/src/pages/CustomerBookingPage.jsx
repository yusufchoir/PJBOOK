import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, Clock, User, Phone, Mail, CreditCard, CheckCircle2, 
  Copy, ExternalLink, QrCode, Key, Printer, Share2, ArrowRight, Sparkles, AlertCircle,
  History, RefreshCw, Search, X, ArrowLeft
} from 'lucide-react';

export default function CustomerBookingPage({
  activePage = 'booking',
  setActivePage,
  selectedCategory = 'All',
  onOpenIoTSimulator
}) {
  const { user } = useAuth();
  const [courts, setCourts] = useState([]);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [activeImageByCourt, setActiveImageByCourt] = useState({});

  // Form Booking Fields (Otomatis terisi dari akun Google / Registrasi Customer)
  const [customerName, setCustomerName] = useState(() => user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(() => user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(() => user?.email || '');

  useEffect(() => {
    if (user?.phone) setCustomerPhone(user.phone);
  }, [user?.phone]);
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(() => {
    const h = Math.min(21, Math.max(7, new Date().getHours()));
    return `${String(h).padStart(2, '0')}:00`;
  });
  const [durationHours, setDurationHours] = useState(2);
  const [vaBank] = useState('QRIS');

  // Available Slots for selected court & date
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Booking Flow Steps: 'FORM' | 'PAYMENT' | 'TICKET'
  const [step, setStep] = useState('FORM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [ticketData, setTicketData] = useState(null);
  const [copiedVa, setCopiedVa] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState({
    active_provider: 'SIMULATION',
    duitku: { configured: false, payment_method: 'SP' },
    xendit: { configured: false }
  });

  useEffect(() => {
    let active = true;
    api.getPaymentGatewayStatus()
      .then((res) => {
        if (active && res?.success && res.data) {
          setGatewayStatus(res.data);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const DUITKU_CHANNEL_LABELS = {
    SP: 'QRIS (ShopeePay / All E-Wallet)',
    NQ: 'QRIS (Nobu Bank)',
    GQ: 'QRIS (Gudang Voucher)',
    BC: 'BCA Virtual Account',
    M2: 'Mandiri Virtual Account',
    I1: 'BNI Virtual Account',
    BR: 'BRI Virtual Account',
    OV: 'OVO',
    DA: 'DANA'
  };

  const activeProvider = gatewayStatus?.active_provider || 'SIMULATION';
  const paymentMethodInfo = (() => {
    if (activeProvider === 'XENDIT') {
      return {
        title: 'Xendit Payment Gateway (Otomatis)',
        desc: 'Mendukung QRIS, Virtual Account (BCA, Mandiri, BNI, BRI), & E-Wallet — terverifikasi otomatis.',
        badge: 'XENDIT AKTIF',
        badgeClass: 'badge badge-success',
        submitLabel: 'Lanjut ke Pembayaran Xendit'
      };
    }
    if (activeProvider === 'DUITKU') {
      const ch = gatewayStatus?.duitku?.payment_method || 'SP';
      const chLabel = DUITKU_CHANNEL_LABELS[ch] || ch;
      return {
        title: `Duitku Payment Gateway — ${chLabel}`,
        desc: 'Pembayaran online terverifikasi otomatis melalui Duitku.com. E-Tiket langsung terbit setelah lunas.',
        badge: 'DUITKU AKTIF',
        badgeClass: 'badge badge-success',
        submitLabel: 'Lanjut ke Pembayaran Duitku'
      };
    }
    return {
      title: 'QRIS / Konfirmasi Manual Admin',
      desc: 'Lakukan pembayaran melalui QRIS atau kasir, lalu pesanan dikonfirmasi oleh Admin untuk menerbitkan E-Tiket.',
      badge: 'KONFIRMASI MANUAL',
      badgeClass: 'badge badge-info',
      submitLabel: 'Buat Pesanan & Lihat Pembayaran'
    };
  })();

  // History Transaksi Pelanggan
  const [myBookings, setMyBookings] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('ALL'); // 'ALL' | 'PAID' | 'PENDING'
  const [historySearch, setHistorySearch] = useState('');
  const [openingTicketId, setOpeningTicketId] = useState(null);

  const loadMyBookings = async (showSpinner = false) => {
    if (!user) return;
    if (showSpinner) setLoadingHistory(true);
    try {
      const res = await api.getBookings();
      if (res?.success && Array.isArray(res.data)) {
        const sorted = [...res.data].sort((a, b) => {
          const tA = new Date(a.created_at || a.booking_date || 0).getTime();
          const tB = new Date(b.created_at || b.booking_date || 0).getTime();
          return tB - tA;
        });
        setMyBookings(sorted);
      }
    } catch (err) {
      console.error('[Load My Bookings Failed]', err);
    } finally {
      if (showSpinner) setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadMyBookings(true);
  }, [user, step, activePage]);

  useEffect(() => {
    if (activePage === 'history' || activePage === 'booking') {
      if (step !== 'FORM') {
        setStep('FORM');
      }
    }
  }, [activePage]);

  const handlePrintCustomerTicket = () => {
    if (!ticketData) return;
    const esc = (val) => String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const qrImg = ticketData.ticket?.qrDataUrl || '';
    const qrToken = ticketData.ticket?.qr_token || '-';
    const pinCode = ticketData.ticket?.pin_code || '';
    const bookingCode = ticketData.booking_code || ticketData.id || '-';
    const custName = ticketData.customer_name || '-';
    const courtName = ticketData.court_name || '-';
    const bDate = String(ticketData.booking_date || '').slice(0, 10);
    const sTime = String(ticketData.start_time || '').slice(0, 5);
    const eTime = String(ticketData.end_time || '').slice(0, 5);

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>E-Tiket Akses Ruangan - ${esc(bookingCode)}</title>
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
      width: 340px;
      border: 2px dashed #94a3b8;
      border-radius: 14px;
      padding: 20px;
      text-align: center;
    }
    .title {
      font-size: 16px;
      font-weight: 800;
      margin: 0 0 4px;
      color: #0f2942;
    }
    .subtitle {
      font-size: 11px;
      color: #64748b;
      margin-bottom: 14px;
      font-family: monospace;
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
    .label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.05em;
    }
    .pin {
      font-size: 22px;
      font-weight: 800;
      font-family: monospace;
      letter-spacing: 0.2em;
      color: #0f2942;
      margin: 4px 0 10px;
    }
    .token {
      font-size: 14px;
      font-weight: 700;
      font-family: monospace;
      color: #0f766e;
      margin: 2px 0 12px;
    }
    .details {
      text-align: left;
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
      font-size: 13px;
      line-height: 1.65;
    }
    .note {
      margin-top: 10px;
      padding: 8px 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      font-size: 11px;
      color: #475569;
      text-align: left;
      line-height: 1.45;
    }
  </style>
</head>
<body>
  <div class="ticket">
    <h1 class="title">E-Tiket Akses Ruangan</h1>
    <div class="subtitle">ID: ${esc(bookingCode)}</div>
    ${qrImg ? `<div class="qr-box"><img src="${qrImg}" alt="QR Code" /></div>` : ''}
    ${pinCode ? `<div class="label">PIN AKSES PINTU (6 DIGIT)</div><div class="pin">${esc(pinCode)}</div>` : ''}
    <div class="label">KODE AKSES QR</div>
    <div class="token">${esc(qrToken)}</div>
    <div class="details">
      <div>Pemesan: <strong>${esc(custName)}</strong></div>
      <div>Ruangan: <strong>${esc(courtName)}</strong></div>
      <div>Jadwal: <strong>${esc(bDate)} (${esc(sTime)} - ${esc(eTime)} WIB)</strong></div>
    </div>
    <div class="note">
      Pintu otomatis aktif mulai 15 menit sebelum sesi hingga 10 menit setelah sesi selesai.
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

  const handleOpenHistoryTicket = async (booking) => {
    setOpeningTicketId(booking.id);
    try {
      const detail = await api.getBookingById(booking.id);
      if (detail?.success && detail.data) {
        if (detail.data.status === 'CONFIRMED' || detail.data.status === 'COMPLETED') {
          setTicketData(detail.data);
          setStep('TICKET');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (detail.data.payment) {
          setBookingResult({
            booking: detail.data,
            payment: detail.data.payment
          });
          setStep('PAYMENT');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        alert(detail?.message || 'Gagal memuat detail transaksi.');
      }
    } catch (err) {
      alert('Gagal memuat detail transaksi.');
    } finally {
      setOpeningTicketId(null);
    }
  };

  const filteredHistory = myBookings.filter((b) => {
    if (historyFilter === 'PAID' && b.status !== 'CONFIRMED' && b.status !== 'COMPLETED') return false;
    if (historyFilter === 'PENDING' && b.status !== 'PENDING') return false;
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    const code = String(b.booking_code || b.id || '').toLowerCase();
    const court = String(b.court_name || '').toLowerCase();
    const date = String(b.booking_date || '').toLowerCase();
    const time = `${String(b.start_time || '').slice(0, 5)}-${String(b.end_time || '').slice(0, 5)}`.toLowerCase();
    const status = String(b.status || '').toLowerCase();
    return code.includes(q) || court.includes(q) || date.includes(q) || time.includes(q) || status.includes(q);
  });

  // Load Courts
  useEffect(() => {
    async function load() {
      try {
        const res = await api.getCourts(selectedCategory);
        if (res.success) {
          setCourts(res.data);
          if (res.data.length > 0 && !selectedCourt) {
            setSelectedCourt(res.data[0]);
          }
        }
      } catch (err) {
        console.error('[Load Courts Failed]', err);
      }
    }
    load();
  }, [selectedCategory]);

  // Load Slots whenever selected court or date changes + live sync every 4 seconds with Super Admin
  useEffect(() => {
    if (!selectedCourt) return;
    let active = true;

    async function loadCourtSlots(showLoader = false) {
      if (showLoader) setLoadingSlots(true);
      try {
        const res = await api.getCourtSlots(selectedCourt.id, bookingDate);
        if (active && res.success) {
          setSlots(res.slots);
          if (showLoader) {
            const currentSlot = res.slots.find(s => s.time === startTime);
            if (!currentSlot || !currentSlot.is_available) {
              const currentHourStr = `${String(new Date().getHours()).padStart(2, '0')}:00`;
              const upcomingAvail = res.slots.find(s => s.is_available && s.time >= currentHourStr);
              const firstAvail = upcomingAvail || res.slots.find(s => s.is_available);
              if (firstAvail) setStartTime(firstAvail.time);
            }
          }
        }
      } catch (e) {
        console.error('[Load Slots Failed]', e);
      } finally {
        if (active && showLoader) setLoadingSlots(false);
      }
    }

    loadCourtSlots(true);
    const timer = setInterval(() => loadCourtSlots(false), 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedCourt, bookingDate]);

  // Helper cek apakah slot jam mencukupi untuk durasi yang dipilih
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

  // Otomatis sesuaikan startTime jika durasi bertambah dan slot berikutnya bentrok
  useEffect(() => {
    if (slots.length > 0 && startTime) {
      if (!isSlotValidForDuration(startTime, durationHours)) {
        const firstValid = slots.find(s => isSlotValidForDuration(s.time, durationHours));
        if (firstValid) setStartTime(firstValid.time);
      }
    }
  }, [durationHours, slots]);

  // Total Price calculation
  const hourlyRate = selectedCourt ? Number(selectedCourt.hourly_rate) : 0;
  const totalPrice = hourlyRate * durationHours;

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !selectedCourt) {
      alert('Mohon lengkapi nama pelanggan, nomor telepon, dan pilih lapangan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createBooking({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        court_id: selectedCourt.id,
        booking_date: bookingDate,
        start_time: startTime,
        duration_hours: durationHours,
        va_bank: vaBank,
        auto_pay: false
      });

      if (res.success) {
        setBookingResult(res.data);
        setStep('PAYMENT');
      } else {
        alert(res.message || 'Pemesanan gagal.');
      }
    } catch (err) {
      alert('Terjadi kesalahan saat memproses booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auto-polling status pembayaran QRIS setiap 3 detik: begitu status PAID, otomatis tampilkan E-Tiket (QR Code & PIN)
  useEffect(() => {
    if (step !== 'PAYMENT' || !bookingResult?.payment?.id || !bookingResult?.booking?.id) return;
    let active = true;

    const checkPayment = async () => {
      try {
        const res = await api.getPaymentStatus(bookingResult.payment.id);
        if (active && res?.success && res.data?.status === 'PAID') {
          const detail = await api.getBookingById(bookingResult.booking.id);
          if (active && detail?.success) {
            setTicketData(detail.data);
            setStep('TICKET');
          }
        }
      } catch (_) {}
    };

    const timer = setInterval(checkPayment, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [step, bookingResult]);

  const handleSimulatePayment = async () => {
    if (!bookingResult || !bookingResult.payment) return;
    try {
      const res = await api.simulatePayment(bookingResult.payment.id);
      if (res.success) {
        // Fetch full booking detail including ticket and QR image
        const detail = await api.getBookingById(bookingResult.booking.id);
        if (detail.success) {
          setTicketData(detail.data);
          setStep('TICKET');
        }
      } else {
        alert('Simulasi pembayaran gagal.');
      }
    } catch (err) {
      alert('Gagal menyimulasikan pembayaran.');
    }
  };

  const copyVa = () => {
    if (bookingResult?.payment?.va_number) {
      navigator.clipboard.writeText(bookingResult.payment.va_number);
      setCopiedVa(true);
      setTimeout(() => setCopiedVa(false), 2000);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* STEP 1: FORM BOOKING (Hanya tampil saat menu Booking aktif) */}
      {step === 'FORM' && activePage !== 'history' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.2fr) minmax(320px, 1fr)', gap: '2rem' }}>
          
          {/* Left Column: Court Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Courts Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {courts.map(c => {
                const isSelected = selectedCourt?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCourt(c)}
                    style={{
                      background: isSelected ? 'rgba(15, 41, 66, 0.05)' : 'var(--bg-card)',
                      border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                      borderRadius: '16px',
                      padding: '1rem',
                      display: 'flex',
                      gap: '1rem',
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', width: '132px', flexShrink: 0 }}>
                      {(() => {
                        const photos = Array.isArray(c.images) && c.images.length > 0 ? c.images : (c.image_url ? [c.image_url] : []);
                        const activeIdx = activeImageByCourt[c.id] || 0;
                        const activeSrc = photos[activeIdx] || photos[0];
                        return (
                          <>
                            {activeSrc ? (
                              <img
                                src={activeSrc}
                                alt={c.name}
                                style={{
                                  width: '132px',
                                  height: '95px',
                                  borderRadius: '12px',
                                  objectFit: 'cover'
                                }}
                              />
                            ) : (
                              <div style={{
                                width: '132px',
                                height: '95px',
                                borderRadius: '12px',
                                background: '#f1f5f9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.72rem',
                                color: 'var(--text-dim)'
                              }}>
                                Belum ada foto
                              </div>
                            )}
                            {photos.length > 1 && (
                              <div style={{ display: 'flex', gap: '0.25rem', overflowX: 'auto', paddingBottom: '2px' }}>
                                {photos.map((pUrl, pIdx) => (
                                  <img
                                    key={`${pUrl}-${pIdx}`}
                                    src={pUrl}
                                    alt={`${c.name} ${pIdx + 1}`}
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      setActiveImageByCourt(prev => ({ ...prev, [c.id]: pIdx }));
                                    }}
                                    style={{
                                      width: '28px',
                                      height: '22px',
                                      borderRadius: '4px',
                                      objectFit: 'cover',
                                      cursor: 'pointer',
                                      border: activeIdx === pIdx ? '2px solid var(--primary)' : '1px solid #cbd5e1',
                                      flexShrink: 0
                                    }}
                                  />
                                ))}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>{c.category}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>🚪 {c.iot_device_id}</span>
                        </div>
                        <h3 style={{ fontSize: '1.1rem', marginTop: '0.25rem' }}>{c.name}</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.description}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                          Buka: 24 Jam (00:00 - 24:00)
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>
                          Rp {Number(c.hourly_rate).toLocaleString('id-ID')}<span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/jam</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Reservation Form */}
          <div className="glass-card">
            <h2 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={22} style={{ color: 'var(--primary)' }} /> Form Reservasi & Waktu
            </h2>

            <form onSubmit={handleBookingSubmit}>
              {/* Customer Info */}
              <div className="form-group">
                <label className="form-label">NAMA LENGKAP PELANGGAN *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="Contoh: Hendra Setiawan"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">NO. WHATSAPP (AKTIF) *</label>
                  <input
                    type="tel"
                    required
                    className="form-input"
                    placeholder="081234567890"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">EMAIL (OPSIONAL)</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="email@domain.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Date & Duration */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">TANGGAL BOOKING *</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={bookingDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setBookingDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">DURASI BOOKING *</label>
                  <select 
                    className="form-select"
                    value={durationHours}
                    onChange={(e) => {
                      const nextDur = Number(e.target.value);
                      setDurationHours(nextDur);
                      if (nextDur === 24) {
                        setStartTime('00:00');
                      }
                    }}
                  >
                    {Array.from({ length: 8 }, (_, idx) => idx + 1).map(h => (
                      <option key={h} value={h}>
                        {h} Jam ({h} Sesi)
                      </option>
                    ))}
                    <option value={24}>1 Hari (24 Jam)</option>
                  </select>
                </div>
              </div>

              {/* Interactive Slot Selector */}
              <div className="form-group">
                <label className="form-label">PILIH JAM MULAI SESI (24 JAM) *</label>
                {loadingSlots ? (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Memuat slot jam tersedia...</div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))',
                    gap: '0.45rem',
                    maxHeight: '195px',
                    overflowY: 'auto',
                    padding: '0.25rem'
                  }}>
                    {slots.map(s => {
                      const isBooked = !s.is_available;
                      const isFullDayBlocked = durationHours === 24 && !isBooked;
                      const isSelected = !isFullDayBlocked && startTime === s.time;
                      const isSlotValid = s.is_available && isSlotValidForDuration(s.time, durationHours);
                      const isInsufficientDuration = s.is_available && !isSlotValid;
                      const isYellowBlocked = isFullDayBlocked || isInsufficientDuration;
                      const tooltip = isBooked
                        ? `Jam ${s.time} sudah dibooking`
                        : isFullDayBlocked
                        ? `Durasi 1 Hari (24 Jam) otomatis memblokir seluruh jam (00:00 - 24:00)`
                        : isInsufficientDuration
                        ? `Jam ${s.time} tersedia, tetapi durasi ${durationHours} jam melewati/bentrok slot berikutnya (kurangi durasi jika ingin mulai jam ini)`
                        : `Jam ${s.time} tersedia`;
                      return (
                        <button
                          key={s.time}
                          type="button"
                          disabled={isFullDayBlocked || !isSlotValid}
                          onClick={() => setStartTime(s.time)}
                          title={tooltip}
                          style={{
                            padding: '0.5rem 0.25rem',
                            borderRadius: '8px',
                            border: isSelected
                              ? '1.5px solid var(--primary)'
                              : isBooked
                                ? '1px solid #fecaca'
                                : isYellowBlocked
                                  ? '1px dashed #fcd34d'
                                  : '1px solid var(--border-subtle)',
                            background: isSelected
                              ? 'var(--primary)'
                              : isBooked
                                ? '#fef2f2'
                                : isYellowBlocked
                                  ? '#fffbeb'
                                  : '#f8fafc',
                            color: isSelected
                              ? '#ffffff'
                              : isBooked
                                ? '#dc2626'
                                : isYellowBlocked
                                  ? '#b45309'
                                  : 'var(--text-main)',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            cursor: !isFullDayBlocked && isSlotValid ? 'pointer' : 'not-allowed',
                            textDecoration: isBooked ? 'line-through' : 'none',
                            opacity: isBooked ? 0.85 : isYellowBlocked ? 0.85 : 1
                          }}
                        >
                          {s.time}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '0.5rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'var(--primary)', display: 'inline-block' }} /> Dipilih
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', display: 'inline-block' }} /> Tersedia
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#dc2626', fontWeight: 600 }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#fef2f2', border: '1px solid #fecaca', display: 'inline-block' }} /> Sudah Dibooking
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#b45309' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#fffbeb', border: '1px dashed #fcd34d', display: 'inline-block' }} /> {durationHours === 24 ? 'Terblok Penuh (24 Jam)' : `Sisa < ${durationHours} Jam`}
                  </span>
                </div>
              </div>

              {/* Payment Method (Dinamis mengikuti pengaturan Payment Gateway Super Admin) */}
              <div className="form-group">
                <label className="form-label">METODE PEMBAYARAN *</label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.8rem 1rem',
                  borderRadius: '11px',
                  border: '1.5px solid var(--primary)',
                  background: 'rgba(15, 41, 66, 0.05)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    {activeProvider === 'XENDIT' || activeProvider === 'DUITKU'
                      ? <CreditCard size={22} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      : <QrCode size={22} style={{ color: 'var(--primary)', flexShrink: 0 }} />}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--primary)' }}>
                        {paymentMethodInfo.title}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {paymentMethodInfo.desc}
                      </div>
                    </div>
                  </div>
                  <span className={paymentMethodInfo.badgeClass}>{paymentMethodInfo.badge}</span>
                </div>
              </div>

              {/* Order Summary Box */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <span>Lapangan:</span>
                  <strong style={{ color: 'var(--text-main)' }}>{selectedCourt ? selectedCourt.name : '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  <span>Jadwal:</span>
                  <span style={{ color: 'var(--text-main)' }}>
                    {durationHours === 24
                      ? `${bookingDate} (${startTime} - ${startTime} +1 Hari)`
                      : `${bookingDate} (${startTime} - ${String((parseInt(startTime.slice(0,2)) + durationHours) % 24).padStart(2, '0')}:00)`}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  <span>Durasi:</span>
                  <span style={{ color: 'var(--text-main)' }}>{durationHours === 24 ? '1 Hari (24 Jam)' : `${durationHours} Jam`}</span>
                </div>
                <div style={{
                  borderTop: '1px solid var(--border-subtle)',
                  marginTop: '0.75rem',
                  paddingTop: '0.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontWeight: 700 }}>Total Pembayaran:</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)' }}>
                    Rp {totalPrice.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || !selectedCourt}
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
              >
                {activeProvider === 'XENDIT' || activeProvider === 'DUITKU'
                  ? <CreditCard size={20} />
                  : <QrCode size={20} />}
                {isSubmitting ? 'Memproses Pemesanan...' : paymentMethodInfo.submitLabel}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* STEP 2: QRIS PAYMENT SCREEN */}
      {step === 'PAYMENT' && bookingResult && (
        <div style={{ maxWidth: '640px', margin: '0 auto', width: '100%' }}>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ textAlign: 'center' }}>
              <span className="badge badge-warning" style={{ marginBottom: '0.5rem' }}>
                <Clock size={14} /> Menunggu Pembayaran
              </span>
              <h2>Selesaikan Pembayaran QRIS</h2>
              <p>Scan QR Code QRIS di bawah ini melalui aplikasi M-Banking atau E-Wallet Anda.</p>
            </div>

            {/* QRIS Detail Box */}
            <div style={{
              background: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Metode Pembayaran</span>
                <span className="badge badge-info">QRIS</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem', padding: '0.5rem 0' }}>
                <div style={{
                  background: '#ffffff',
                  padding: '1rem',
                  borderRadius: '16px',
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 6px 18px rgba(15, 41, 66, 0.08)',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f2942', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                    {bookingResult.payment.payment_provider === 'XENDIT'
                      ? `XENDIT PAYMENT GATEWAY (${String(bookingResult.payment.xendit_env || 'SANDBOX').toUpperCase()})`
                      : bookingResult.payment.payment_provider === 'DUITKU'
                      ? `QRIS • DUITKU PAYMENT GATEWAY (${String(bookingResult.payment.duitku_env || 'SANDBOX').toUpperCase()})`
                      : 'QRIS • KONFIRMASI MANUAL ADMIN'}
                  </div>
                  <img
                    src={
                      bookingResult.payment.payment_provider === 'SIMULATION' && gatewayStatus?.manual?.qris_image_url
                        ? gatewayStatus.manual.qris_image_url
                        : (bookingResult.payment.qris_qr_url || '/qris-payment.jpg')
                    }
                    alt="QRIS Pembayaran"
                    style={{ width: '240px', height: '240px', objectFit: 'contain', display: 'block', margin: '0 auto', borderRadius: '8px' }}
                  />
                  {bookingResult.payment.payment_provider === 'SIMULATION' && (gatewayStatus?.manual?.bank_name || gatewayStatus?.manual?.account_number || gatewayStatus?.manual?.instructions) && (
                    <div style={{
                      marginTop: '0.85rem',
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      textAlign: 'left',
                      fontSize: '0.82rem',
                      color: '#0f172a',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem'
                    }}>
                      <div style={{ fontWeight: 800, color: '#0f2942', fontSize: '0.78rem', letterSpacing: '0.03em' }}>
                        INFORMASI TRANSFER MANUAL
                      </div>
                      {gatewayStatus.manual.bank_name && (
                        <div>Bank: <strong>{gatewayStatus.manual.bank_name}</strong></div>
                      )}
                      {gatewayStatus.manual.account_number && (
                        <div>No. Rekening: <strong style={{ fontFamily: 'monospace', fontSize: '0.9rem', color: '#0f766e' }}>{gatewayStatus.manual.account_number}</strong></div>
                      )}
                      {gatewayStatus.manual.account_holder && (
                        <div>Atas Nama: <strong>{gatewayStatus.manual.account_holder}</strong></div>
                      )}
                      {gatewayStatus.manual.instructions && (
                        <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem', lineHeight: 1.45 }}>
                          {gatewayStatus.manual.instructions}
                        </div>
                      )}
                      {gatewayStatus.manual.whatsapp_confirm && (() => {
                        const cleanWa = String(gatewayStatus.manual.whatsapp_confirm).replace(/[^0-9]/g, '').replace(/^0/, '62');
                        const waText = encodeURIComponent(
                          `Halo Admin, saya ingin konfirmasi pembayaran manual untuk booking ${bookingResult.booking.id} (${bookingResult.booking.court_name}) sebesar Rp ${Number(bookingResult.payment.amount || 0).toLocaleString('id-ID')}.`
                        );
                        return (
                          <a
                            href={`https://wa.me/${cleanWa}?text=${waText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary btn-sm"
                            style={{ marginTop: '0.45rem', textDecoration: 'none', justifyContent: 'center' }}
                          >
                            Konfirmasi Pembayaran via WhatsApp →
                          </a>
                        );
                      })()}
                    </div>
                  )}
                  {bookingResult.payment.payment_url && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <a
                        href={bookingResult.payment.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
                      >
                        {bookingResult.payment.payment_provider === 'XENDIT'
                          ? 'Buka Halaman Pembayaran Xendit →'
                          : 'Buka Halaman Pembayaran Duitku →'}
                      </a>
                    </div>
                  )}
                  {bookingResult.payment.is_dynamic_qris && (
                    <div style={{
                      marginTop: '0.5rem',
                      display: 'inline-block',
                      background: '#ecfdf5',
                      color: '#047857',
                      border: '1px solid #a7f3d0',
                      borderRadius: '999px',
                      padding: '2px 10px',
                      fontSize: '0.7rem',
                      fontWeight: 700
                    }}>
                      ✓ QRIS Dinamis — Nominal Rp {Number(bookingResult.payment.amount).toLocaleString('id-ID')} otomatis terisi
                    </div>
                  )}
                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.45rem' }}>
                    Scan menggunakan GoPay, OVO, DANA, ShopeePay, atau M-Banking
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px'
                }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary)' }}>
                    Ref: {bookingResult.payment.va_number}
                  </span>
                  <button onClick={copyVa} className="btn btn-secondary btn-sm">
                    <Copy size={14} /> {copiedVa ? 'Tersalin!' : 'Salin Ref'}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Total Tagihan</span>
                <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f2942' }}>
                  Rp {Number(bookingResult.payment.amount).toLocaleString('id-ID')}
                </span>
              </div>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span>Nomor Booking: <strong>{bookingResult.booking.id}</strong> | Pemesan: <strong>{bookingResult.booking.customer_name}</strong></span>
                {(bookingResult.payment.payment_provider === 'DUITKU' || bookingResult.payment.payment_provider === 'XENDIT') ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#047857', fontWeight: 700 }}>
                    <span className="live-indicator" style={{ width: '8px', height: '8px' }} />
                    Mendeteksi pembayaran otomatis...
                  </span>
                ) : (
                  <span style={{ color: '#b45309', fontWeight: 700 }}>
                    Menunggu konfirmasi Admin
                  </span>
                )}
              </div>
            </div>

            {/* Instruksi Konfirmasi Pembayaran Manual (Khusus Mode Manual — tanpa tombol simulasi) */}
            {(!bookingResult.payment.payment_provider || bookingResult.payment.payment_provider === 'SIMULATION') && (() => {
              const waNum = gatewayStatus?.manual?.whatsapp_confirm || '';
              const emailAdmin = gatewayStatus?.manual?.email_confirm || '';
              const cleanWa = String(waNum).replace(/[^0-9]/g, '').replace(/^0/, '62');
              const amountText = `Rp ${Number(bookingResult.payment.amount || 0).toLocaleString('id-ID')}`;
              const confirmMsg = `Halo Admin, saya ingin mengirimkan bukti pembayaran manual untuk booking ${bookingResult.booking.id} (${bookingResult.booking.court_name}) sebesar ${amountText} atas nama ${bookingResult.booking.customer_name}.`;
              const mailSubject = encodeURIComponent(`Konfirmasi Pembayaran Manual - ${bookingResult.booking.id}`);
              const mailBody = encodeURIComponent(confirmMsg);

              return (
                <div style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '12px',
                  padding: '1.15rem 1.25rem',
                  textAlign: 'left',
                  color: '#78350f'
                }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#92400e', marginBottom: '0.35rem' }}>
                    Kirim Bukti Pembayaran ke Admin
                  </div>
                  <p style={{ fontSize: '0.8rem', margin: '0 0 0.85rem', lineHeight: 1.5, color: '#78350f' }}>
                    Setelah melakukan pembayaran, silakan kirimkan <strong>bukti transfer / QRIS</strong> beserta Nomor Booking <strong>{bookingResult.booking.id}</strong> ke <strong>WhatsApp Admin</strong> atau <strong>Email Admin</strong> agar segera dikonfirmasi dan E-Tiket Anda aktif.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                    {waNum && (
                      <a
                        href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(confirmMsg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ flex: '1 1 200px', textDecoration: 'none', justifyContent: 'center', background: '#059669', borderColor: '#059669' }}
                      >
                        <Phone size={15} /> Kirim Bukti via WA ({waNum})
                      </a>
                    )}
                    {emailAdmin && (
                      <a
                        href={`mailto:${emailAdmin}?subject=${mailSubject}&body=${mailBody}`}
                        className="btn btn-secondary btn-sm"
                        style={{ flex: '1 1 200px', textDecoration: 'none', justifyContent: 'center' }}
                      >
                        <Mail size={15} /> Kirim Bukti via Email ({emailAdmin})
                      </a>
                    )}
                  </div>
                  {!waNum && !emailAdmin && (
                    <div style={{ fontSize: '0.76rem', color: '#92400e', fontStyle: 'italic' }}>
                      Hubungi petugas / admin di lokasi dengan menunjukkan bukti bayar &amp; Nomor Booking <strong>{bookingResult.booking.id}</strong>.
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              onClick={() => setStep('FORM')}
              className="btn btn-secondary"
              style={{ width: '100%' }}
            >
              Kembali ke Pemesanan
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: E-TICKET GENERATED & QR CODE DISPLAY */}
      {step === 'TICKET' && ticketData && (
        <div style={{ maxWidth: '680px', margin: '0 auto', width: '100%' }}>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#ecfdf5',
                color: '#047857',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}>
                <CheckCircle2 size={36} />
              </div>
              <h2>Pembayaran Berhasil & Tiket Terbit!</h2>
              <p>Tiket akses IoT pintu otomatis Anda telah aktif dan siap digunakan.</p>
            </div>

            {/* Visual E-Ticket Card (Executive Corporate Smart Pass) */}
            <div style={{
              background: 'linear-gradient(135deg, #0f2942 0%, #164e63 100%)',
              border: '1px solid rgba(15, 41, 66, 0.25)',
              borderRadius: '20px',
              padding: '1.75rem',
              color: '#f8fafc',
              boxShadow: '0 16px 36px -10px rgba(15, 41, 66, 0.35)',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.16)', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ffffff' }}>PatraBooking Smart Pass</div>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(226, 232, 240, 0.75)' }}>ID: {ticketData.id}</div>
                </div>
                <span className="badge badge-success">Tiket Aktif</span>
              </div>

              {/* QR Code and PIN Display */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(180px, 1fr) 1.2fr',
                gap: '1.5rem',
                alignItems: 'center',
                margin: '1.5rem 0'
              }}>
                {/* QR Code Image */}
                <div style={{
                  background: '#ffffff',
                  padding: '1rem',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {ticketData.ticket?.qrDataUrl ? (
                    <img 
                      src={ticketData.ticket.qrDataUrl} 
                      alt="QR Code Tiket" 
                      style={{ width: '180px', height: '180px', display: 'block' }} 
                    />
                  ) : (
                    <div style={{ width: '180px', height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000' }}>
                      <QrCode size={100} />
                    </div>
                  )}
                  <div style={{ fontSize: '0.65rem', color: '#334155', fontWeight: 700, marginTop: '0.35rem' }}>
                    SCAN DI SCANNER PINTU IOT
                  </div>
                </div>

                {/* PIN 6-Digit & Schedule */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'rgba(226, 232, 240, 0.72)' }}>PIN AKSES PINTU (6 DIGIT KEYPAD):</div>
                    <div style={{
                      fontSize: '2.1rem',
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      letterSpacing: '0.2em',
                      color: '#67e8f9',
                      marginTop: '0.1rem'
                    }}>
                      {ticketData.ticket?.pin_code || '------'}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ color: 'rgba(226, 232, 240, 0.72)' }}>Ruangan / Fasilitas:</div>
                    <strong style={{ color: '#ffffff' }}>{ticketData.court_name}</strong>
                  </div>

                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ color: 'rgba(226, 232, 240, 0.72)' }}>Jadwal Sesi:</div>
                    <span style={{ color: '#bae6fd', fontWeight: 600 }}>
                      {ticketData.booking_date} | {ticketData.start_time.slice(0,5)} - {ticketData.end_time.slice(0,5)} WIB
                    </span>
                  </div>

                  <div style={{
                    fontSize: '0.75rem',
                    background: 'rgba(255,255,255,0.1)',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    color: '#e2e8f0'
                  }}>
                    ℹ️ Pintu utama otomatis terbuka <strong>15 menit sebelum</strong> sesi hingga <strong>10 menit setelah</strong> sesi selesai melalui <strong>Scan QR Code</strong> atau <strong>Ketik PIN 6 Digit</strong>.
                  </div>
                </div>
              </div>

              {/* Customer footer */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'rgba(226, 232, 240, 0.82)' }}>
                <span>Pemesan: <strong style={{ color: '#fff' }}>{ticketData.customer_name}</strong></span>
                <span>Token QR: <code style={{ color: '#bae6fd' }}>{ticketData.ticket?.qr_token}</code></span>
              </div>
            </div>

            {/* Actions */}
            <div>
              <button
                type="button"
                onClick={handlePrintCustomerTicket}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <Printer size={18} /> Cetak E-Tiket &amp; Struk
              </button>
            </div>

            <button
              onClick={() => {
                setStep('FORM');
                setTicketData(null);
                setBookingResult(null);
                if (setActivePage) setActivePage('booking');
              }}
              className="btn btn-outline"
              style={{ width: '100%' }}
            >
              Buat Pemesanan Lain
            </button>
          </div>
        </div>
      )}

      {/* MENU TERPISAH: HISTORY TRANSAKSI PELANGGAN */}
      {step === 'FORM' && activePage === 'history' && user && (
        <div
          id="history-transaksi"
          style={{
            background: '#ffffff',
            borderRadius: '18px',
            padding: '1.5rem',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#0f2942',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <History size={19} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  History Transaksi Saya
                </h2>
                <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  Riwayat penyewaan ruangan &amp; akses E-Tiket QR / PIN milik akun <strong>{user.name}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              {setActivePage && (
                <button
                  type="button"
                  onClick={() => setActivePage('booking')}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '999px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <ArrowLeft size={14} /> Kembali ke Booking
                </button>
              )}
              <button
                type="button"
                onClick={() => loadMyBookings(true)}
                disabled={loadingHistory}
                title="Muat ulang riwayat transaksi"
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: '999px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: loadingHistory ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
              >
                <RefreshCw size={13} /> {loadingHistory ? 'Memuat...' : 'Refresh'}
              </button>
            </div>
          </div>

          {/* Search Bar & Filter Status */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.7rem', marginBottom: '1rem' }}>
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '420px' }}>
              <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Cari kode booking, ruangan, tanggal, atau status..."
                style={{
                  width: '100%',
                  padding: '0.52rem 2rem 0.52rem 2.2rem',
                  borderRadius: '9px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  fontSize: '0.82rem',
                  color: '#0f172a',
                  boxSizing: 'border-box'
                }}
              />
              {historySearch && (
                <button
                  type="button"
                  onClick={() => setHistorySearch('')}
                  aria-label="Hapus pencarian"
                  style={{
                    position: 'absolute',
                    right: '0.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '2px'
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: `Semua (${myBookings.length})` },
                { id: 'PAID', label: `Lunas (${myBookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length})` },
                { id: 'PENDING', label: `Menunggu (${myBookings.filter(b => b.status === 'PENDING').length})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryFilter(tab.id)}
                  style={{
                    padding: '0.38rem 0.75rem',
                    borderRadius: '999px',
                    border: historyFilter === tab.id ? '1px solid #0f2942' : '1px solid #cbd5e1',
                    background: historyFilter === tab.id ? '#0f2942' : '#f8fafc',
                    color: historyFilter === tab.id ? '#ffffff' : '#334155',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingHistory && myBookings.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
              Memuat riwayat transaksi...
            </div>
          ) : filteredHistory.length === 0 ? (
            <div style={{
              padding: '2rem 1rem',
              textAlign: 'center',
              border: '1px dashed #cbd5e1',
              borderRadius: '12px',
              color: '#64748b',
              fontSize: '0.84rem',
              background: '#f8fafc'
            }}>
              Belum ada riwayat transaksi{historyFilter !== 'ALL' ? ' pada filter ini' : ''}. Silakan pilih ruangan di atas untuk membuat reservasi pertama Anda.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                    {['Kode Booking', 'Ruangan / Fasilitas', 'Tanggal & Jam', 'Total Bayar', 'Status', 'Aksi'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0.7rem 0.6rem', fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((b) => {
                    const isPaid = b.status === 'CONFIRMED' || b.status === 'COMPLETED';
                    const isPending = b.status === 'PENDING';
                    const statusStyle = isPaid
                      ? { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0', label: 'LUNAS' }
                      : isPending
                      ? { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'MENUNGGU BAYAR' }
                      : { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', label: b.status || 'BATAL' };

                    return (
                      <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.78rem', fontFamily: 'monospace', fontWeight: 700, color: '#0f2942', whiteSpace: 'nowrap' }}>
                          {b.booking_code || b.id}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.83rem', fontWeight: 700, color: '#0f172a' }}>
                          {b.court_name || `Ruangan #${b.court_id}`}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', color: '#334155', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 700 }}>{String(b.booking_date || '').slice(0, 10)}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {String(b.start_time || '').slice(0, 5)} - {String(b.end_time || '').slice(0, 5)} WIB ({b.duration_hours || 1} Jam)
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.83rem', fontWeight: 800, color: '#0f766e', whiteSpace: 'nowrap' }}>
                          Rp {Number(b.total_price || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', whiteSpace: 'nowrap' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '3px 9px',
                            borderRadius: '999px',
                            background: statusStyle.bg,
                            color: statusStyle.color,
                            border: `1px solid ${statusStyle.border}`
                          }}>
                            {statusStyle.label}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', whiteSpace: 'nowrap' }}>
                          {isPaid ? (
                            <button
                              type="button"
                              onClick={() => handleOpenHistoryTicket(b)}
                              disabled={openingTicketId === b.id}
                              style={{
                                padding: '0.38rem 0.75rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#0f766e',
                                color: '#ffffff',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: openingTicketId === b.id ? 'wait' : 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem'
                              }}
                            >
                              <QrCode size={14} /> {openingTicketId === b.id ? 'Membuka...' : 'Lihat E-Tiket'}
                            </button>
                          ) : isPending ? (
                            <button
                              type="button"
                              onClick={() => handleOpenHistoryTicket(b)}
                              disabled={openingTicketId === b.id}
                              style={{
                                padding: '0.38rem 0.75rem',
                                borderRadius: '8px',
                                border: '1px solid #f59e0b',
                                background: '#fffbeb',
                                color: '#b45309',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: openingTicketId === b.id ? 'wait' : 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem'
                              }}
                            >
                              <CreditCard size={14} /> {openingTicketId === b.id ? 'Membuka...' : 'Lanjutkan Bayar'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
