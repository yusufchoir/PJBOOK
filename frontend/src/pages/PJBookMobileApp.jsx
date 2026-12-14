import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Home, Calendar, Ticket, User, Clock, CheckCircle2,
  QrCode, Key, Sparkles, ExternalLink, RefreshCw, Smartphone,
  LogOut, LogIn, UserPlus, Mail, Lock, Phone
} from 'lucide-react';

export default function PJBookMobileApp() {
  const { user, isAuthenticated, login, register, loginWithGoogle, logout } = useAuth();

  // Mobile Auth Screen States (when !isAuthenticated)
  const [authMode, setAuthMode] = useState('GOOGLE'); // 'GOOGLE' | 'LOGIN' | 'REGISTER'
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Bottom Nav Tabs: 'home' | 'book' | 'tickets' | 'profile'
  const [activeTab, setActiveTab] = useState('home');

  // Courts & Filter
  const [courts, setCourts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCourt, setSelectedCourt] = useState(null);

  // Booking Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(() => {
    const h = Math.min(21, Math.max(7, new Date().getHours()));
    return `${String(h).padStart(2, '0')}:00`;
  });
  const [durationHours, setDurationHours] = useState(2);
  const [vaBank, setVaBank] = useState('BCA');
  const [slots, setSlots] = useState([]);

  // Checkout Flow: 'SELECT' | 'PAYMENT'
  const [checkoutStep, setCheckoutStep] = useState('SELECT');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingBooking, setPendingBooking] = useState(null);
  const [activeTicketModal, setActiveTicketModal] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [copiedVa, setCopiedVa] = useState(false);

  // Sync logged-in user into booking fields
  useEffect(() => {
    if (user) {
      setCustomerName(user.name || '');
      setCustomerEmail(user.email || '');
      setCustomerPhone(user.phone || '081299887766');
    }
  }, [user]);

  // Load Courts & Recent Bookings/Tickets
  const loadMobileData = async () => {
    try {
      const res = await api.getCourts(selectedCategory);
      if (res.success) {
        setCourts(res.data);
        if (res.data.length > 0 && !selectedCourt) {
          setSelectedCourt(res.data[0]);
        }
      }

      const bookRes = await api.getBookings();
      if (bookRes.success) {
        const list = [];
        for (const b of bookRes.data.slice(0, 12)) {
          try {
            const detail = await api.getBookingById(b.id);
            if (detail.success && detail.data.ticket) {
              list.push(detail.data);
            }
          } catch (_) {}
        }
        setMyTickets(list);
      }
    } catch (e) {
      console.error('[PJBOOK Load Error]', e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadMobileData();
    }
  }, [isAuthenticated, selectedCategory]);

  // Load Court Slots
  useEffect(() => {
    async function fetchSlots() {
      if (!selectedCourt || !isAuthenticated) return;
      try {
        const res = await api.getCourtSlots(selectedCourt.id, bookingDate);
        if (res.success) {
          setSlots(res.slots);
          const currentSlot = res.slots.find(s => s.time === startTime);
          if (!currentSlot || !currentSlot.is_available) {
            const currentHourStr = `${String(Math.max(7, new Date().getHours())).padStart(2, '0')}:00`;
            const nextAvail = res.slots.find(s => s.is_available && s.time >= currentHourStr) || res.slots.find(s => s.is_available);
            if (nextAvail) setStartTime(nextAvail.time);
          }
        }
      } catch (_) {}
    }
    fetchSlots();
  }, [selectedCourt, bookingDate, isAuthenticated]);

  // AUTH HANDLERS FOR PJBOOK MOBILE
  const handleGoogleSignIn = async (gEmail, gName, gPhone = '081299887766') => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await loginWithGoogle({
        email: gEmail,
        name: gName,
        phone: gPhone
      });
      if (!res.success) {
        setAuthError(res.message || 'Gagal masuk dengan Google.');
      }
    } catch (err) {
      setAuthError('Gagal menghubungi layanan autentikasi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleMobileLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await login(authEmail, authPassword);
      if (!res.success) {
        setAuthError(res.message || 'Email atau password salah.');
      }
    } catch (err) {
      setAuthError('Koneksi ke server gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleMobileRegister = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await register({
        name: authName,
        email: authEmail,
        password: authPassword,
        phone: authPhone
      });
      if (res.success) {
        setAuthPassword('');
        setAuthTab('LOGIN');
        setAuthError('Registrasi berhasil! Silakan login dengan email & password Anda.');
      } else {
        setAuthError(res.message || 'Gagal mendaftarkan akun.');
      }
    } catch (err) {
      setAuthError('Koneksi ke server gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSelectCourtForBooking = (court) => {
    setSelectedCourt(court);
    setCheckoutStep('SELECT');
    setActiveTab('book');
  };

  const handleCreateMobileBooking = async (e) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !selectedCourt) {
      alert('Lengkapi nama dan nomor WhatsApp Anda.');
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
        va_bank: vaBank
      });

      if (res.success) {
        setPendingBooking(res.data);
        setCheckoutStep('PAYMENT');
      } else {
        alert(res.message || 'Gagal membuat pesanan di PJBOOK.');
      }
    } catch (err) {
      alert('Terjadi kesalahan koneksi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    if (!pendingBooking || !pendingBooking.payment) return;
    setIsSubmitting(true);
    try {
      const res = await api.simulatePayment(pendingBooking.payment.id);
      if (res.success) {
        const detail = await api.getBookingById(pendingBooking.booking.id);
        if (detail.success) {
          setActiveTicketModal(detail.data);
          setCheckoutStep('SELECT');
          setPendingBooking(null);
          await loadMobileData();
          setActiveTab('tickets');
        }
      }
    } catch (err) {
      alert('Gagal mengonfirmasi pembayaran VA.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalPrice = (selectedCourt ? Number(selectedCourt.hourly_rate) : 0) * durationHours;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 50% 0%, #0f172a 0%, #050811 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.25rem 0.75rem'
    }}>
      {/* Top Desktop Helper Bar */}
      <div style={{
        width: '100%',
        maxWidth: '430px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '0.75rem',
        padding: '0 0.25rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#94a3b8' }}>
          <Smartphone size={14} style={{ color: '#10b981' }} />
          <span><strong>PJBOOK Mobile App</strong> (iOS / Android)</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <a
            href="/"
            style={{ fontSize: '0.72rem', color: '#10b981', textDecoration: 'none', fontWeight: 600 }}
          >
            ← Kembali ke Web Utama
          </a>
        </div>
      </div>

      {/* Smartphone Mockup Container */}
      <div style={{
        width: '100%',
        maxWidth: '430px',
        height: '840px',
        maxHeight: '90vh',
        background: '#090d16',
        borderRadius: '38px',
        border: '6px solid #1e293b',
        boxShadow: '0 25px 60px rgba(0,0,0,0.75), 0 0 30px rgba(16, 185, 129, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative'
      }}>
        {/* Mobile Status Bar & Notch */}
        <div style={{
          padding: '0.6rem 1.4rem 0.4rem',
          background: '#0b1120',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.72rem',
          fontWeight: 700,
          color: '#cbd5e1'
        }}>
          <span>{new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
          <div style={{
            width: '90px',
            height: '16px',
            background: '#020617',
            borderRadius: '10px'
          }}></div>
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
            <span>5G</span>
            <span>🔋 98%</span>
          </div>
        </div>

        {/* PJBOOK App Header */}
        <div style={{
          padding: '0.7rem 1.15rem',
          background: 'rgba(11, 17, 32, 0.95)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '10px',
            padding: '0.28rem 0.55rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 3px 10px rgba(0,0,0,0.3)'
          }}>
            <img
              src="/logo-pjbooking.png"
              alt="PJBOOKING"
              style={{
                height: '32px',
                width: 'auto',
                objectFit: 'contain'
              }}
            />
          </div>

          {isAuthenticated && (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                onClick={loadMobileData}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#cbd5e1',
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
                title="Refresh"
              >
                <RefreshCw size={15} />
              </button>
              <button
                onClick={logout}
                style={{
                  background: 'rgba(244,63,94,0.12)',
                  border: '1px solid rgba(244,63,94,0.25)',
                  color: '#fb7185',
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
                title="Keluar Akun"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>

        {/* =========================================================================
            JIKA CUSTOMER BELUM LOGIN: TAMPILKAN LAYAR UTAMA LOGIN GOOGLE / REGISTRASI
            ========================================================================= */}
        {!isAuthenticated ? (
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {/* Welcome Banner */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(16,185,129,0.18) 0%, rgba(6,182,212,0.15) 100%)',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: '18px',
              padding: '1.1rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fff' }}>
                Masuk ke Aplikasi PJBOOK
              </div>
              <div style={{ fontSize: '0.74rem', color: '#cbd5e1', marginTop: '0.3rem', lineHeight: 1.4 }}>
                Customer wajib masuk menggunakan <strong>Email Google (Gmail)</strong> atau <strong>Registrasi Akun</strong> sebelum masuk ke halaman Booking Lapangan.
              </div>
            </div>

            {/* Mode Switcher */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '0.3rem',
              background: '#111827',
              padding: '0.3rem',
              borderRadius: '12px'
            }}>
              {[
                { id: 'GOOGLE', label: 'Google Gmail' },
                { id: 'LOGIN', label: 'Login Email' },
                { id: 'REGISTER', label: 'Registrasi' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setAuthMode(m.id); setAuthError(''); }}
                  style={{
                    padding: '0.5rem 0.25rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: authMode === m.id ? '#10b981' : 'transparent',
                    color: authMode === m.id ? '#fff' : '#94a3b8',
                    fontSize: '0.73rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {authError && (
              <div style={{
                background: 'rgba(244,63,94,0.15)',
                border: '1px solid rgba(244,63,94,0.35)',
                color: '#fda4af',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                fontSize: '0.75rem'
              }}>
                {authError}
              </div>
            )}

            {/* MODE 1: LOGIN DENGAN AKUN GOOGLE (GMAIL) */}
            {authMode === 'GOOGLE' && (
              <div style={{
                background: '#111827',
                border: '1px solid rgba(255,255,255,0.09)',
                borderRadius: '16px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.8rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  </svg>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fff' }}>
                    Pilih Akun Google Anda:
                  </span>
                </div>

                {[
                  { name: 'Tomi Saputra', email: 'tomi.saputra@gmail.com', phone: '081299887766' },
                  { name: 'Budi Santoso', email: 'budi@gmail.com', phone: '08135551234' }
                ].map(acc => (
                  <div
                    key={acc.email}
                    onClick={() => handleGoogleSignIn(acc.email, acc.name, acc.phone)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.75rem',
                      background: '#090d16',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#4285F4',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.8rem'
                      }}>
                        {acc.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff' }}>{acc.name}</div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>{acc.email}</div>
                      </div>
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '0.62rem' }}>Masuk ➔</span>
                  </div>
                ))}

                {/* Custom Google Account Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!authEmail) return;
                    handleGoogleSignIn(
                      authEmail,
                      authName || authEmail.split('@')[0],
                      authPhone || '081299887766'
                    );
                  }}
                  style={{
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    paddingTop: '0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
                    Atau gunakan Email Google lainnya:
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    style={{ fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="Nama Lengkap Anda"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                  />
                  <input
                    type="email"
                    required
                    className="form-input"
                    style={{ fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="nama.anda@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                  <input
                    type="tel"
                    className="form-input"
                    style={{ fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="No. WhatsApp (contoh: 0812xxxx)"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={authLoading}
                    style={{
                      width: '100%',
                      padding: '0.65rem',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#ffffff',
                      color: '#0f172a',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      marginTop: '0.2rem'
                    }}
                  >
                    {authLoading ? 'Memproses...' : 'Masuk dengan Email Google'}
                  </button>
                </form>
              </div>
            )}

            {/* MODE 2: LOGIN EMAIL & PASSWORD */}
            {authMode === 'LOGIN' && (
              <form
                onSubmit={handleMobileLogin}
                style={{
                  background: '#111827',
                  border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: '16px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}
              >
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#fff' }}>
                  Login Akun Pelanggan PJBOOK
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>ALAMAT EMAIL</label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="budi@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>PASSWORD</label>
                  <input
                    type="password"
                    required
                    className="form-input"
                    style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '0.65rem', fontSize: '0.82rem' }}
                >
                  <LogIn size={16} />
                  {authLoading ? 'Memverifikasi...' : 'Masuk ke PJBOOK'}
                </button>
              </form>
            )}

            {/* MODE 3: REGISTRASI AKUN CUSTOMER BARU */}
            {authMode === 'REGISTER' && (
              <form
                onSubmit={handleMobileRegister}
                style={{
                  background: '#111827',
                  border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: '16px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}
              >
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#fff' }}>
                  Registrasi Member Baru PJBOOK
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>NAMA LENGKAP *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    style={{ marginTop: '0.2rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="Contoh: Tomi Saputra"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>EMAIL GOOGLE / AKTIF *</label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    style={{ marginTop: '0.2rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="Contoh: tomi@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>NO. WHATSAPP *</label>
                  <input
                    type="tel"
                    required
                    className="form-input"
                    style={{ marginTop: '0.2rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="Contoh: 081299887766"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 700 }}>PASSWORD (MIN. 6 KARAKTER) *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="form-input"
                    style={{ marginTop: '0.2rem', fontSize: '0.8rem', padding: '0.55rem' }}
                    placeholder="Minimal 6 karakter"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '0.65rem', fontSize: '0.82rem', marginTop: '0.2rem' }}
                >
                  <UserPlus size={16} />
                  {authLoading ? 'Mendaftarkan...' : 'Daftar & Masuk ke Booking'}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* =========================================================================
             JIKA SUDAH LOGIN: TAMPILKAN HALAMAN BERANDA, BOOKING & TIKET PJBOOK
             ========================================================================= */
          <>
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem'
            }}>
              {/* TAB 1: HOME (BERANDA PJBOOK) */}
              {activeTab === 'home' && (
                <>
                  {/* Hero Welcome Card */}
                  <div style={{
                    background: 'linear-gradient(135deg, #059669 0%, #0284c7 100%)',
                    borderRadius: '18px',
                    padding: '1.15rem',
                    color: '#fff',
                    boxShadow: '0 10px 25px rgba(16, 185, 129, 0.25)'
                  }}>
                    <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                      Halo, {user?.name || customerName} ({user?.email}) 👋
                    </div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '0.2rem' }}>
                      Mau Olahraga Apa Hari Ini?
                    </div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.9, marginTop: '0.35rem', lineHeight: 1.4 }}>
                      Booking lapangan instan & buka pintu otomatis Hikvision DS-K1T342MFX dengan PIN 6 digit atau QR di HP Anda!
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
                      <button
                        onClick={() => setActiveTab('book')}
                        style={{
                          background: '#ffffff',
                          color: '#0f172a',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        + Booking Sekarang
                      </button>
                      <button
                        onClick={() => setActiveTab('tickets')}
                        style={{
                          background: 'rgba(0,0,0,0.25)',
                          color: '#ffffff',
                          border: '1px solid rgba(255,255,255,0.3)',
                          borderRadius: '10px',
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Lihat PIN Pintu ({myTickets.length})
                      </button>
                    </div>
                  </div>

                  {/* Category Pills */}
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.5rem' }}>
                      Kategori Olahraga
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                      {['All', 'Padel'].map(cat => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          style={{
                            padding: '0.4rem 0.85rem',
                            borderRadius: '999px',
                            border: '1px solid',
                            borderColor: selectedCategory === cat ? '#10b981' : 'rgba(255,255,255,0.1)',
                            background: selectedCategory === cat ? 'rgba(16, 185, 129, 0.2)' : '#111827',
                            color: selectedCategory === cat ? '#34d399' : '#94a3b8',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            cursor: 'pointer'
                          }}
                        >
                          {cat === 'All' ? 'Semua' : cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Courts List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1' }}>
                      Pilih Lapangan Tersedia ({courts.length})
                    </div>

                    {courts.map(c => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectCourtForBooking(c)}
                        style={{
                          background: '#111827',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          display: 'flex',
                          gap: '0.85rem',
                          padding: '0.7rem',
                          alignItems: 'center'
                        }}
                      >
                        <img
                          src={c.image_url}
                          alt={c.name}
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&q=80';
                          }}
                          style={{
                            width: '78px',
                            height: '78px',
                            borderRadius: '12px',
                            objectFit: 'cover',
                            flexShrink: 0
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            color: '#38bdf8',
                            background: 'rgba(56, 189, 248, 0.12)',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '6px'
                          }}>
                            {c.category}
                          </span>
                          <div style={{
                            fontWeight: 700,
                            fontSize: '0.88rem',
                            color: '#fff',
                            marginTop: '0.25rem',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {c.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                            🕒 {c.open_time.slice(0,5)} - {c.close_time.slice(0,5)} • 🚪 {c.iot_device_id}
                          </div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: '0.35rem'
                          }}>
                            <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#10b981' }}>
                              Rp {Number(c.hourly_rate).toLocaleString('id-ID')}<span style={{ fontSize: '0.65rem', fontWeight: 400, color: '#94a3b8' }}>/jam</span>
                            </span>
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              color: '#fff',
                              background: '#10b981',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '6px'
                            }}>
                              Pesan
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* TAB 2: BOOKING & PEMBAYARAN VA */}
              {activeTab === 'book' && (
                <>
                  {checkoutStep === 'SELECT' && (
                    <form onSubmit={handleCreateMobileBooking} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#fff' }}>
                        Form Booking Lapangan
                      </div>

                      {/* Pilih Lapangan */}
                      <div>
                        <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>PILIH LAPANGAN</label>
                        <select
                          className="form-select"
                          style={{ marginTop: '0.25rem', fontSize: '0.82rem', padding: '0.6rem' }}
                          value={selectedCourt ? selectedCourt.id : ''}
                          onChange={(e) => {
                            const found = courts.find(c => c.id === Number(e.target.value));
                            if (found) setSelectedCourt(found);
                          }}
                        >
                          {courts.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.name} (Rp {Number(c.hourly_rate).toLocaleString('id-ID')}/jam)
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Tanggal & Durasi */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.65rem' }}>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>TANGGAL MAIN</label>
                          <input
                            type="date"
                            required
                            className="form-input"
                            style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                            value={bookingDate}
                            onChange={(e) => setBookingDate(e.target.value)}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>DURASI SESI</label>
                          <select
                            className="form-select"
                            style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                            value={durationHours}
                            onChange={(e) => setDurationHours(Number(e.target.value))}
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                              <option key={h} value={h}>{h} Jam</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Pilih Jam Mulai */}
                      <div>
                        <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>
                          PILIH JAM MULAI (SLOT TERSEDIA)
                        </label>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, 1fr)',
                          gap: '0.4rem',
                          marginTop: '0.35rem'
                        }}>
                          {slots.map(s => (
                            <button
                              type="button"
                              key={s.time}
                              disabled={!s.is_available}
                              onClick={() => setStartTime(s.time)}
                              style={{
                                padding: '0.45rem 0.2rem',
                                borderRadius: '8px',
                                border: '1px solid',
                                borderColor: !s.is_available
                                  ? 'rgba(244,63,94,0.2)'
                                  : startTime === s.time
                                    ? '#10b981'
                                    : 'rgba(255,255,255,0.1)',
                                background: !s.is_available
                                  ? 'rgba(244,63,94,0.08)'
                                  : startTime === s.time
                                    ? '#10b981'
                                    : '#111827',
                                color: !s.is_available
                                  ? '#64748b'
                                  : startTime === s.time
                                    ? '#fff'
                                    : '#cbd5e1',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: s.is_available ? 'pointer' : 'not-allowed'
                              }}
                            >
                              {s.time}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Data Pemesan */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>NAMA PEMESAN</label>
                          <input
                            type="text"
                            required
                            className="form-input"
                            style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>NO. WHATSAPP</label>
                          <input
                            type="tel"
                            required
                            className="form-input"
                            style={{ marginTop: '0.25rem', fontSize: '0.8rem', padding: '0.55rem' }}
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Pilih Bank VA */}
                      <div>
                        <label style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>METODE VIRTUAL ACCOUNT (VA)</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem', marginTop: '0.3rem' }}>
                          {['BCA', 'MANDIRI', 'BNI', 'BRI'].map(bank => (
                            <button
                              type="button"
                              key={bank}
                              onClick={() => setVaBank(bank)}
                              style={{
                                padding: '0.5rem 0.25rem',
                                borderRadius: '8px',
                                border: '1px solid',
                                borderColor: vaBank === bank ? '#10b981' : 'rgba(255,255,255,0.1)',
                                background: vaBank === bank ? 'rgba(16,185,129,0.2)' : '#111827',
                                color: vaBank === bank ? '#34d399' : '#cbd5e1',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                cursor: 'pointer'
                              }}
                            >
                              {bank}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Ringkasan & Submit */}
                      <div style={{
                        background: '#111827',
                        borderRadius: '14px',
                        padding: '0.85rem',
                        border: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: '0.25rem'
                      }}>
                        <div>
                          <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>Total Pembayaran ({durationHours} Jam)</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#10b981' }}>
                            Rp {totalPrice.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="btn btn-primary"
                          style={{ padding: '0.65rem 1.1rem', fontSize: '0.82rem' }}
                        >
                          {isSubmitting ? 'Memproses...' : 'Lanjut Bayar ➔'}
                        </button>
                      </div>
                    </form>
                  )}

                  {checkoutStep === 'PAYMENT' && pendingBooking && (
                    <div style={{
                      background: '#111827',
                      borderRadius: '18px',
                      padding: '1.15rem',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem'
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <span className="badge badge-warning">Menunggu Pembayaran VA</span>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#fff', marginTop: '0.4rem' }}>
                          Bank {pendingBooking.payment.va_bank} Virtual Account
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                          Order ID: {pendingBooking.booking.id}
                        </div>
                      </div>

                      <div style={{
                        background: '#090d16',
                        padding: '0.9rem',
                        borderRadius: '12px',
                        textAlign: 'center',
                        border: '1px dashed rgba(255,255,255,0.15)'
                      }}>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>NOMOR VIRTUAL ACCOUNT</div>
                        <div style={{
                          fontSize: '1.35rem',
                          fontWeight: 900,
                          fontFamily: 'monospace',
                          letterSpacing: '0.08em',
                          color: '#38bdf8',
                          margin: '0.25rem 0'
                        }}>
                          {pendingBooking.payment.va_number}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(pendingBooking.payment.va_number);
                            setCopiedVa(true);
                            setTimeout(() => setCopiedVa(false), 2000);
                          }}
                          style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: 'none',
                            color: '#cbd5e1',
                            padding: '0.25rem 0.65rem',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            cursor: 'pointer'
                          }}
                        >
                          {copiedVa ? '✓ Tersalin' : 'Salin Nomor VA'}
                        </button>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#94a3b8' }}>Lapangan:</span>
                          <strong>{pendingBooking.booking.court_name}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#94a3b8' }}>Jadwal:</span>
                          <strong>{pendingBooking.booking.booking_date} ({pendingBooking.booking.start_time.slice(0,5)} - {pendingBooking.booking.end_time.slice(0,5)})</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#94a3b8' }}>Total Tagihan:</span>
                          <strong style={{ color: '#10b981' }}>Rp {Number(pendingBooking.payment.amount).toLocaleString('id-ID')}</strong>
                        </div>
                      </div>

                      <button
                        onClick={handlePayNow}
                        disabled={isSubmitting}
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '0.75rem', fontSize: '0.85rem' }}
                      >
                        <Sparkles size={16} />
                        {isSubmitting ? 'Memverifikasi...' : 'Konfirmasi Bayar & Terbitkan PIN Pintu'}
                      </button>

                      <button
                        onClick={() => setCheckoutStep('SELECT')}
                        className="btn btn-secondary btn-sm"
                        style={{ width: '100%' }}
                      >
                        Kembali
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* TAB 3: TIKET SAYA (DOMPET PIN & QR CODE PINTU HIKVISION) */}
              {activeTab === 'tickets' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#fff' }}>E-Tiket & PIN Pintu Saya</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        Gunakan PIN 6 digit atau QR ini di terminal Hikvision DS-K1T342MFX
                      </div>
                    </div>
                  </div>

                  {/* Jika ada tiket yang sedang dibuka detailnya */}
                  {activeTicketModal && (
                    <div style={{
                      background: 'linear-gradient(135deg, #0b1325 0%, #111c35 100%)',
                      border: '2px solid #10b981',
                      borderRadius: '18px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      boxShadow: '0 8px 25px rgba(16, 185, 129, 0.25)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="badge badge-success">E-Tiket Aktif • Siap Scan</span>
                        <button
                          onClick={() => setActiveTicketModal(null)}
                          style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.75rem', cursor: 'pointer' }}
                        >
                          Tutup ✕
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        {activeTicketModal.ticket?.qrDataUrl && (
                          <img
                            src={activeTicketModal.ticket.qrDataUrl}
                            alt="QR"
                            style={{ width: '105px', height: '105px', background: '#fff', padding: '6px', borderRadius: '12px' }}
                          />
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>PIN KEYPAD PINTU (6 DIGIT):</div>
                          <div style={{
                            fontSize: '1.85rem',
                            fontWeight: 900,
                            fontFamily: 'monospace',
                            letterSpacing: '0.18em',
                            color: '#10b981'
                          }}>
                            {activeTicketModal.ticket?.pin_code}
                          </div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff', marginTop: '0.2rem' }}>
                            {activeTicketModal.court_name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#38bdf8' }}>
                            {activeTicketModal.booking_date} • {activeTicketModal.start_time.slice(0,5)} - {activeTicketModal.end_time.slice(0,5)}
                          </div>
                        </div>
                      </div>

                      <div style={{
                        background: '#042f2e',
                        border: '1px solid #14b8a6',
                        borderRadius: '8px',
                        padding: '0.65rem 0.75rem',
                        fontSize: '0.74rem',
                        color: '#ccfbf1',
                        lineHeight: 1.4
                      }}>
                        ✓ <strong>Terhubung ke Hardware Hikvision:</strong> PIN <strong>{activeTicketModal.ticket?.pin_code}</strong> aktif otomatis di terminal fisik pintu Lapangan Padel.
                      </div>
                    </div>
                  )}

                  {/* Daftar Semua Tiket */}
                  {myTickets.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b', fontSize: '0.8rem' }}>
                      Belum ada tiket aktif. Yuk pesan lapangan di menu Booking!
                    </div>
                  ) : (
                    myTickets.map(item => (
                      <div
                        key={item.id}
                        onClick={() => setActiveTicketModal(item)}
                        style={{
                          background: '#111827',
                          border: '1px solid rgba(255,255,255,0.09)',
                          borderRadius: '14px',
                          padding: '0.85rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                            {item.id} • {item.customer_name}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#fff', marginTop: '0.15rem' }}>
                            {item.court_name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#38bdf8', marginTop: '0.15rem' }}>
                            📅 {item.booking_date} ({item.start_time.slice(0,5)} - {item.end_time.slice(0,5)})
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.62rem', color: '#94a3b8' }}>PIN PINTU</div>
                          <div style={{
                            fontSize: '1.1rem',
                            fontWeight: 900,
                            fontFamily: 'monospace',
                            color: '#10b981',
                            letterSpacing: '0.1em'
                          }}>
                            {item.ticket?.pin_code}
                          </div>
                          <span style={{ fontSize: '0.65rem', color: '#cbd5e1', textDecoration: 'underline' }}>
                            Buka QR ➔
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: PROFIL PELANGGAN */}
              {activeTab === 'profile' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{
                    background: '#111827',
                    borderRadius: '16px',
                    padding: '1.1rem',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem'
                  }}>
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      fontWeight: 900,
                      color: '#fff'
                    }}>
                      {(user?.name || customerName || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>{user?.name || customerName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{user?.email || customerEmail}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{user?.phone || customerPhone}</div>
                      <span className="badge badge-success" style={{ marginTop: '0.25rem', fontSize: '0.62rem' }}>
                        Akun Terverifikasi ({user?.role || 'CUSTOMER'})
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={logout}
                    className="btn btn-danger btn-sm"
                    style={{ width: '100%' }}
                  >
                    <LogOut size={14} /> Keluar dari Akun PJBOOK
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Navigation Bar (iOS / Android Tab Bar) */}
            <div style={{
              background: '#0b1120',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              padding: '0.55rem 0.75rem 0.85rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '0.25rem'
            }}>
              {[
                { id: 'home', label: 'Beranda', icon: Home },
                { id: 'book', label: 'Booking', icon: Calendar },
                { id: 'tickets', label: 'Tiket & PIN', icon: Ticket },
                { id: 'profile', label: 'Profil', icon: User }
              ].map(tab => {
                const IconComp = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.2rem',
                      color: active ? '#10b981' : '#64748b',
                      cursor: 'pointer',
                      padding: '0.25rem 0'
                    }}
                  >
                    <IconComp size={20} />
                    <span style={{ fontSize: '0.68rem', fontWeight: active ? 800 : 500 }}>
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
