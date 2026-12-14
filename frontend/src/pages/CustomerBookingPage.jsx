import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, Clock, User, Phone, Mail, CreditCard, CheckCircle2, 
  Copy, ExternalLink, QrCode, Key, Printer, Share2, ArrowRight, Sparkles, AlertCircle 
} from 'lucide-react';

export default function CustomerBookingPage({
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
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(() => {
    const h = Math.min(21, Math.max(7, new Date().getHours()));
    return `${String(h).padStart(2, '0')}:00`;
  });
  const [durationHours, setDurationHours] = useState(2);
  const [telegramChatId, setTelegramChatId] = useState('');

  // Available Slots for selected court & date
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Booking Flow Steps: 'FORM' | 'TICKET'
  const [step, setStep] = useState('FORM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketData, setTicketData] = useState(null);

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

  // Load Slots whenever selected court or date changes
  useEffect(() => {
    async function loadCourtSlots() {
      if (!selectedCourt) return;
      setLoadingSlots(true);
      try {
        const res = await api.getCourtSlots(selectedCourt.id, bookingDate);
        if (res.success) {
          setSlots(res.slots);
          // Set first available slot at or after current hour if current startTime is booked
          const currentSlot = res.slots.find(s => s.time === startTime);
          if (!currentSlot || !currentSlot.is_available) {
            const currentHourStr = `${String(Math.max(7, new Date().getHours())).padStart(2, '0')}:00`;
            const upcomingAvail = res.slots.find(s => s.is_available && s.time >= currentHourStr);
            const firstAvail = upcomingAvail || res.slots.find(s => s.is_available);
            if (firstAvail) setStartTime(firstAvail.time);
          }
        }
      } catch (e) {
        console.error('[Load Slots Failed]', e);
      } finally {
        setLoadingSlots(false);
      }
    }
    loadCourtSlots();
  }, [selectedCourt, bookingDate]);

  // Helper cek apakah slot jam mencukupi untuk durasi yang dipilih
  const isSlotValidForDuration = (slotTime, duration) => {
    if (!slots || slots.length === 0) return true;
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
        telegram_chat_id: telegramChatId.trim() || undefined,
        court_id: selectedCourt.id,
        booking_date: bookingDate,
        start_time: startTime,
        duration_hours: durationHours,
        auto_pay: true
      });

      if (res.success && res.data?.booking) {
        setTicketData({
          ...res.data.booking,
          payment: res.data.payment,
          ticket: res.data.ticket,
          notification: res.data.notification
        });
        setStep('TICKET');
      } else {
        alert(res.message || 'Pemesanan gagal.');
      }
    } catch (err) {
      alert('Terjadi kesalahan saat memproses booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* STEP 1: FORM BOOKING */}
      {step === 'FORM' && (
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
                      background: isSelected ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-card)',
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
                                background: 'rgba(255,255,255,0.06)',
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
                                      border: activeIdx === pIdx ? '2px solid var(--primary)' : '1px solid rgba(255,255,255,0.2)',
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
                          Buka: {c.open_time.slice(0,5)} - {c.close_time.slice(0,5)}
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
                  <label className="form-label">NO. HP / KONTAK TELEGRAM *</label>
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
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                  >
                    <option value={1}>1 Jam (1 Sesi)</option>
                    <option value={2}>2 Jam (2 Sesi)</option>
                    <option value={3}>3 Jam (3 Sesi)</option>
                    <option value={4}>4 Jam (4 Sesi)</option>
                  </select>
                </div>
              </div>

              {/* Interactive Slot Selector */}
              <div className="form-group">
                <label className="form-label">PILIH JAM MULAI SESI *</label>
                {loadingSlots ? (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Memuat slot jam tersedia...</div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                    gap: '0.5rem',
                    maxHeight: '140px',
                    overflowY: 'auto',
                    padding: '0.25rem'
                  }}>
                    {slots.map(s => {
                      const isSelected = startTime === s.time;
                      const isSlotValid = s.is_available && isSlotValidForDuration(s.time, durationHours);
                      const tooltip = !s.is_available 
                        ? 'Slot jam ini sudah terisi' 
                        : !isSlotValidForDuration(s.time, durationHours)
                        ? `Durasi ${durationHours} jam melebihi slot kosong berikutnya`
                        : 'Slot tersedia';
                      return (
                        <button
                          key={s.time}
                          type="button"
                          disabled={!isSlotValid}
                          onClick={() => setStartTime(s.time)}
                          title={tooltip}
                          style={{
                            padding: '0.5rem',
                            borderRadius: '8px',
                            border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                            background: isSelected 
                              ? 'var(--primary)' 
                              : !isSlotValid 
                                ? '#1e293b' 
                                : '#0f172a',
                            color: isSelected 
                              ? '#fff' 
                              : !isSlotValid 
                                ? '#64748b' 
                                : 'var(--text-main)',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            cursor: isSlotValid ? 'pointer' : 'not-allowed',
                            textDecoration: !isSlotValid ? 'line-through' : 'none',
                            opacity: isSlotValid ? 1 : 0.55
                          }}
                        >
                          {s.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Telegram Chat ID (Opsional) & Info Pembayaran Otomatis */}
              <div className="form-group">
                <label className="form-label">TELEGRAM CHAT ID (OPSIONAL — NOTIFIKASI E-TIKET)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: 123456789 (kosongkan untuk dikirim ke grup Telegram arena)"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                />
              </div>

              <div style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: '12px',
                padding: '0.9rem 1rem',
                marginBottom: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem'
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                  ⚡ Pembayaran Otomatis &amp; Notifikasi Telegram
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  Pembayaran diproses otomatis secara instan saat pemesanan dikonfirmasi. E-Tiket QR Code langsung terbit dan notifikasi dikirim ke Telegram.
                </div>
              </div>

              {/* Order Summary Box */}
              <div style={{
                background: '#090d16',
                border: '1px solid var(--border-subtle)',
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
                  <span style={{ color: 'var(--text-main)' }}>{bookingDate} ({startTime} - {parseInt(startTime.slice(0,2)) + durationHours}:00)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  <span>Durasi:</span>
                  <span style={{ color: 'var(--text-main)' }}>{durationHours} Jam</span>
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
                <CreditCard size={20} />
                {isSubmitting ? 'Memproses Pembayaran Otomatis...' : 'Bayar Otomatis & Terbitkan E-Tiket'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* STEP 2: E-TICKET GENERATED & QR CODE DISPLAY */}
      {step === 'TICKET' && ticketData && (
        <div style={{ maxWidth: '680px', margin: '0 auto', width: '100%' }}>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.2)',
                color: 'var(--primary)',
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

            {/* Visual E-Ticket Card */}
            <div style={{
              background: 'linear-gradient(135deg, #090d16 0%, #131c31 100%)',
              border: '2px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '20px',
              padding: '1.75rem',
              boxShadow: 'var(--shadow-glow)',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>PatraBooking Smart Pass</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>ID: {ticketData.id}</div>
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

                {/* QR Access Info & Schedule */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>METODE AKSES PINTU:</div>
                    <div style={{
                      fontSize: '1.1rem',
                      fontWeight: 800,
                      color: 'var(--primary)',
                      marginTop: '0.15rem'
                    }}>
                      QR Code Only (1 Pintu Utama Hikvision)
                    </div>
                  </div>

                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ color: 'var(--text-dim)' }}>Lapangan:</div>
                    <strong style={{ color: '#fff' }}>{ticketData.court_name}</strong>
                  </div>

                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ color: 'var(--text-dim)' }}>Jadwal Main:</div>
                    <span style={{ color: 'var(--accent-cyan)' }}>
                      {ticketData.booking_date} | {ticketData.start_time.slice(0,5)} - {ticketData.end_time.slice(0,5)} WIB
                    </span>
                  </div>

                  <div style={{
                    fontSize: '0.75rem',
                    background: 'rgba(255,255,255,0.05)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    color: 'var(--text-muted)'
                  }}>
                    ℹ️ Pintu utama otomatis terbuka <strong>15 menit sebelum</strong> sesi hingga <strong>10 menit setelah</strong> sesi selesai dengan scan QR Code.
                  </div>
                </div>
              </div>

              {/* Customer footer */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                <span>Pemesan: <strong>{ticketData.customer_name}</strong></span>
                <span>Token QR: <code>{ticketData.ticket?.qr_token}</code></span>
              </div>
            </div>

            {/* Status Integrasi Terminal Fisik Hikvision */}
            <div style={{
              background: '#042f2e',
              border: '1px solid #14b8a6',
              borderRadius: '12px',
              padding: '1rem',
              color: '#ccfbf1',
              fontSize: '0.86rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, color: '#2dd4bf' }}>
                <CheckCircle2 size={18} /> QR Code Terdaftar di 1 Pintu Utama Hikvision!
              </div>
              <div style={{ fontSize: '0.82rem', color: '#99f6e4', lineHeight: 1.45 }}>
                QR Code tiket Anda telah otomatis disinkronkan ke Terminal Fisik <strong>Hikvision DS-K1T342MFX</strong> (1 Pintu Utama).
                Sentuh icon <strong>QR Code</strong> di layar mesin lalu arahkan QR Code ini ke kamera untuk membuka pintu.
              </div>
            </div>

            {/* Status Notifikasi Telegram */}
            <div style={{
              background: 'rgba(14, 165, 233, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '12px',
              padding: '0.95rem 1rem',
              color: '#bae6fd',
              fontSize: '0.84rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem'
            }}>
              <div style={{ fontWeight: 800, color: '#38bdf8' }}>
                📨 Notifikasi Telegram ({ticketData.notification?.mode === 'LIVE' ? 'Terkirim via Bot Telegram' : 'Tercatat di Log Sistem'})
              </div>
              <div style={{ fontSize: '0.78rem', color: '#e0f2fe', lineHeight: 1.45 }}>
                {ticketData.notification?.mode === 'LIVE'
                  ? `Detail E-Tiket & kode akses pintu telah dikirim ke Telegram (${ticketData.notification?.sent_to}).`
                  : 'Detail E-Tiket telah dicatat untuk notifikasi Telegram. Setel TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID agar terkirim langsung ke Bot Telegram.'}
              </div>
            </div>

            {/* Actions */}
            <div>
              <button
                onClick={() => window.print()}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <Printer size={18} /> Cetak E-Tiket & Struk
              </button>
            </div>

            <button
              onClick={() => {
                setStep('FORM');
                setTicketData(null);
              }}
              className="btn btn-outline"
              style={{ width: '100%' }}
            >
              Buat Pemesanan Lain
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
