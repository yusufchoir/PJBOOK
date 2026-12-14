import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  UserCheck, Calendar, CheckSquare, DoorOpen, LogOut,
  Printer, RefreshCw, ChevronLeft, ChevronRight, Cpu, ShieldCheck, Search
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, isAdmin, login, logout } = useAuth();

  // Standalone Login State for Admin Kasir Portal (/admin)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [dbStatus, setDbStatus] = useState(null);

  // Navigasi Section Aktif di 1 Halaman
  const [activeSection, setActiveSection] = useState('pos');

  // Data States (Sinkron dengan Super Admin & MySQL)
  const [courts, setCourts] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dateBookings, setDateBookings] = useState([]);
  const [scheduleFilterMode, setScheduleFilterMode] = useState('ALL'); // 'ALL' | 'DATE'
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState('');
  const [doorStatusMsg, setDoorStatusMsg] = useState('');

  // Walk-in POS Form
  const [walkInForm, setWalkInForm] = useState({
    customer_name: '',
    customer_phone: '',
    court_id: '',
    booking_date: new Date().toISOString().split('T')[0],
    start_time: `${String(Math.min(21, Math.max(8, new Date().getHours()))).padStart(2, '0')}:00`,
    duration_hours: 2
  });
  const [walkInSuccessTicket, setWalkInSuccessTicket] = useState(null);

  const loadOperationalData = async () => {
    if (!isAdmin) return;
    try {
      const [courtsRes, allBookingsRes, bookDateRes, statusRes] = await Promise.all([
        api.getCourts(),
        api.getBookings(),
        api.getBookings({ date: scheduleDate }),
        api.getStatus().catch(() => null)
      ]);
      if (statusRes?.database) {
        setDbStatus(statusRes.database);
      }
      if (courtsRes?.success && Array.isArray(courtsRes.data)) {
        setCourts(courtsRes.data);
        if (courtsRes.data.length > 0 && !walkInForm.court_id) {
          setWalkInForm(prev => ({ ...prev, court_id: courtsRes.data[0].id }));
        }
      }
      if (allBookingsRes?.success && Array.isArray(allBookingsRes.data)) {
        setAllBookings(allBookingsRes.data);
      }
      if (bookDateRes?.success && Array.isArray(bookDateRes.data)) {
        setDateBookings(bookDateRes.data);
      }
    } catch (err) {
      console.error('[Admin Kasir Load Error]', err);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadOperationalData();
    // Auto-refresh interval 4 detik agar sinkron real-time saat pelanggan booking dari web/HP
    const timer = setInterval(() => {
      loadOperationalData();
    }, 4000);
    return () => clearInterval(timer);
  }, [scheduleDate, isAdmin]);

  const handleAdminLogin = async (e) => {
    if (e) e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await login(loginEmail, loginPassword);
      if (!res.success) {
        setLoginError(res.message || 'Login Admin Kasir gagal.');
      }
    } catch (err) {
      setLoginError('Gagal terhubung ke server.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createWalkInBooking(walkInForm);
      if (res.success) {
        const detail = await api.getBookingById(res.data.booking.id);
        if (detail.success) {
          setWalkInSuccessTicket(detail.data);
          loadOperationalData();
        }
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert('Gagal memproses booking walk-in.');
    }
  };

  const handleRemoteOpenDoor = async (deviceId, courtName) => {
    setDoorStatusMsg(`Mengirim sinyal ISAPI Buka Pintu ke ${courtName} (${deviceId})...`);
    try {
      const res = await api.remoteControlHikvisionDoor(deviceId, 'open');
      if (res.success) {
        setDoorStatusMsg(`✅ Pintu ${courtName} (${deviceId}) berhasil dibuka selama 5 detik!`);
      } else {
        setDoorStatusMsg(`⚠️ Gagal membuka pintu: ${res.message}`);
      }
    } catch (err) {
      setDoorStatusMsg('⚠️ Gagal menghubungi perangkat Hikvision DS-K1T342MFX.');
    }
  };

  const changeDateBy = (days) => {
    const cur = new Date(scheduleDate);
    if (isNaN(cur.getTime())) {
      setScheduleDate(new Date().toISOString().split('T')[0]);
      return;
    }
    cur.setDate(cur.getDate() + days);
    setScheduleDate(cur.toISOString().split('T')[0]);
  };

  const displayedBookings = (scheduleFilterMode === 'ALL' ? allBookings : dateBookings).filter(b => {
    if (!scheduleSearchQuery.trim()) return true;
    const q = scheduleSearchQuery.toLowerCase();
    const cust = (b.customer_name || '').toLowerCase();
    const court = (b.court_name || '').toLowerCase();
    const code = (b.booking_code || '').toLowerCase();
    const date = (b.booking_date || '').toLowerCase();
    return cust.includes(q) || court.includes(q) || code.includes(q) || date.includes(q);
  });

  // ===========================================================================
  // STANDALONE LOGIN SCREEN KHUSUS ADMIN KASIR / OPERASIONAL (:5051 / /admin)
  // ===========================================================================
  if (!isAdmin) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 60%, #115e59 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
      }}>
        <div style={{
          maxWidth: '440px',
          width: '100%',
          background: '#ffffff',
          borderRadius: '18px',
          padding: '2.25rem',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.35)',
          color: '#0f172a'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{
              margin: '0 auto 0.85rem',
              display: 'flex',
              justifyContent: 'center'
            }}>
              <img
                src="/logo-pjbooking.png"
                alt="PJBOOKING - Jadwalkan & Kelola Lapangan Olahraga"
                style={{
                  maxWidth: '250px',
                  width: '100%',
                  height: 'auto',
                  objectFit: 'contain'
                }}
              />
            </div>
            <div style={{
              display: 'inline-block',
              background: '#ccfbf1',
              color: '#0f766e',
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              marginBottom: '0.5rem',
              letterSpacing: '0.05em'
            }}>
              PORTAL KHUSUS ADMIN KASIR / RESEPSIONIS
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Admin Operasional & POS
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.35rem' }}>
              Halaman ini khusus untuk petugas resepsionis/kasir dan terpisah penuh dari halaman Super Admin.
            </p>
          </div>

          {loginError && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: '0.75rem',
              borderRadius: '10px',
              fontSize: '0.82rem',
              marginBottom: '1rem',
              fontWeight: 500
            }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                EMAIL ADMIN KASIR
              </label>
              <input
                type="email"
                required
                placeholder="admin@patrabooking.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '0.88rem'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                PASSWORD
              </label>
              <input
                type="password"
                required
                placeholder="Masukkan password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '0.88rem'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              style={{
                width: '100%',
                padding: '0.8rem',
                borderRadius: '10px',
                border: 'none',
                background: '#0f766e',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                marginTop: '0.25rem'
              }}
            >
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Portal Admin Kasir'}
            </button>
          </form>

          <div style={{
            marginTop: '1.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.76rem',
            color: '#64748b'
          }}>
            <a href="/superadmin" style={{ color: '#1e40af', textDecoration: 'none', fontWeight: 600 }}>
              Portal Super Admin ↗
            </a>
            <a href="/" style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}>
              Web Customer ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8fafc',
      color: '#0f172a',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      {/* TOP NAVIGATION HEADER BAR (NO SIDEBAR) */}
      {dbStatus?.mode === 'memory' && (
        <div style={{
          background: '#fef3c7',
          borderBottom: '1px solid #f59e0b',
          color: '#92400e',
          padding: '0.55rem 2rem',
          fontSize: '0.82rem',
          fontWeight: 600,
          textAlign: 'center'
        }}>
          ⚠️ {dbStatus.warning || 'Database MySQL tidak tersambung. Aplikasi berjalan dalam mode in-memory fallback (data tidak permanen).'}
        </div>
      )}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)'
      }}>
        <div style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.85rem 2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          {/* Brand & Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              height: '46px',
              padding: '4px 10px',
              background: '#ffffff',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
            }}>
              <img
                src="/logo-pjbooking.png"
                alt="PJBOOKING"
                style={{ height: '36px', objectFit: 'contain' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                  Meja Kasir & Operasional
                </span>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#0f766e',
                  background: '#ccfbf1',
                  padding: '2px 8px',
                  borderRadius: '20px',
                  border: '1px solid #99f6e4'
                }}>
                  KASIR STAFF
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Walk-in POS • Cetak Tiket & PIN 6-Digit • Kontrol Gerbang Hikvision
              </div>
            </div>
          </div>

          {/* Center Nav Pills */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: '#f1f5f9',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid #e2e8f0'
          }}>
            {[
              { id: 'pos', label: 'Walk-in POS & Tiket', icon: CheckSquare },
              { id: 'jadwal', label: 'Jadwal Harian Lapangan', icon: Calendar },
              { id: 'kontrol-pintu', label: 'Kontrol Pintu Hikvision', icon: DoorOpen }
            ].map(item => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    const el = document.getElementById(`section-${item.id}`);
                    if (el) {
                      const y = el.getBoundingClientRect().top + window.pageYOffset - 90;
                      window.scrollTo({ top: y, behavior: 'smooth' });
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.55rem 1rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: active ? '#0f766e' : 'transparent',
                    color: active ? '#ffffff' : '#475569',
                    fontWeight: active ? 700 : 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease'
                  }}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Actions & User Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={loadOperationalData}
              title="Muat ulang data terbaru"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.38rem 0.75rem',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem'
              }}>
                {user?.name ? user.name.charAt(0).toUpperCase() : 'K'}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>{user?.name || 'Kasir'}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Staff Kasir</div>
              </div>
            </div>

            <button
              onClick={logout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid #fecaca',
                background: '#fff1f2',
                color: '#dc2626',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <LogOut size={14} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN OPERATIONAL CONTENT (FULL WIDTH EDGE-TO-EDGE) */}
      <main style={{ width: '100%', boxSizing: 'border-box', padding: '1.75rem 2rem 4rem' }}>
        {/* QUICK SUMMARY STRIP */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
          marginBottom: '1.75rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#ccfbf1',
              color: '#0f766e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <CheckSquare size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                STATUS LAYANAN KASIR
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                Walk-in POS Aktif
              </div>
            </div>
          </div>

          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#e0e7ff',
              color: '#4338ca',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Calendar size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                TOTAL BOOKING TERDATA
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {allBookings.length} Sesi Terjadwal
              </div>
            </div>
          </div>

          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <DoorOpen size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                TERMINAL PINTU HIKVISION
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {courts.length} Lapangan Terhubung
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: WALK-IN POS & STRUK TIKET */}
        <div id="section-pos" style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.05fr) minmax(320px, 1.15fr)', gap: '1.5rem', marginBottom: '1.75rem' }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Input Pemesanan Walk-In (Kasir)
                </h2>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Input data booking langsung di lokasi & cetak struk PIN
                </div>
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '6px' }}>
                POS LOKAL
              </span>
            </div>

              <form onSubmit={handleWalkInSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NAMA PELANGGAN *</label>
                  <input
                    type="text"
                    required
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    placeholder="Contoh: Andi Pratama"
                    value={walkInForm.customer_name}
                    onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_name: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NO. HP / TELEGRAM PELANGGAN</label>
                  <input
                    type="tel"
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    placeholder="0812xxxxxx"
                    value={walkInForm.customer_phone}
                    onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>PILIH LAPANGAN *</label>
                  <select
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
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
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      value={walkInForm.booking_date}
                      onChange={(e) => setWalkInForm(prev => ({ ...prev, booking_date: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>JAM MULAI *</label>
                    <input
                      type="time"
                      required
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      value={walkInForm.start_time}
                      onChange={(e) => setWalkInForm(prev => ({ ...prev, start_time: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>DURASI *</label>
                    <select
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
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
                    padding: '0.8rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0f766e',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer'
                  }}
                >
                  Proses Pembayaran Tunai & Cetak PIN Pintu
                </button>
              </form>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '1.75rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Struk Tiket & PIN Pintu Hikvision DS-K1T342MFX
                  </h2>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Barcode QR Code untuk scan di 1 pintu utama Hikvision
                  </div>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#ecfdf5', color: '#059669', padding: '3px 8px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                  CETAK STRUK
                </span>
              </div>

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
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>AKSES PINTU UTAMA (QR CODE ONLY):</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, fontFamily: 'monospace', color: '#0f766e', marginTop: '0.2rem' }}>
                      {walkInSuccessTicket.ticket?.qr_token}
                    </div>
                  </div>
                  <div style={{ width: '100%', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div>Pelanggan: <strong>{walkInSuccessTicket.customer_name}</strong></div>
                    <div>Lapangan: <strong>{walkInSuccessTicket.court_name}</strong></div>
                    <div>Jadwal: <strong>{walkInSuccessTicket.booking_date} ({walkInSuccessTicket.start_time.slice(0,5)} - {walkInSuccessTicket.end_time.slice(0,5)})</strong></div>
                  </div>
                  <div style={{
                    width: '100%',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '8px',
                    padding: '0.65rem 0.8rem',
                    fontSize: '0.78rem',
                    color: '#166534',
                    lineHeight: 1.4
                  }}>
                    ✓ <strong>Hardware Hikvision Fisik Terhubung:</strong> QR Code otomatis aktif di 1 Pintu Utama Hikvision (10.2.11.20).
                  </div>
                  <div style={{ width: '100%' }}>
                    <button
                      onClick={() => window.print()}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                    >
                      <Printer size={15} /> Cetak Struk Tiket QR Code
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', fontSize: '0.85rem' }}>
                  Belum ada struk tiket yang dipilih. Silakan buat booking Walk-in baru atau pilih dari tab Jadwal Harian.
                </div>
              )}
            </div>
          </div>

        {/* SECTION 2: JADWAL HARIAN LAPANGAN */}
        <div id="section-jadwal" style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
            marginBottom: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Jadwal Reservasi Lapangan
                  </h2>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: '#e0f2fe',
                    color: '#0284c7',
                    padding: '2px 8px',
                    borderRadius: '6px'
                  }}>
                    {displayedBookings.length} Booking
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Sinkron otomatis dengan Super Admin & MySQL. Klik "Lihat PIN & Struk" untuk menampilkan struk tiket di atas.
                </div>
              </div>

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
                  Semua Jadwal ({allBookings.length})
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
                  Filter Tanggal ({dateBookings.length})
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
                  onClick={() => changeDateBy(-1)}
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
                  onClick={() => changeDateBy(1)}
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
                  placeholder="Cari nama, ID, atau lapangan..."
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
                    {['Tanggal', 'ID Booking', 'Pelanggan', 'Lapangan', 'Jam Sesi', 'Status', 'Cetak Tiket / PIN'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#475569', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayedBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.84rem' }}>
                        {scheduleFilterMode === 'DATE'
                          ? `Belum ada jadwal booking pada tanggal ${scheduleDate}. Silakan klik tab "Semua Jadwal" atau ganti tanggal.`
                          : 'Tidak ada booking yang sesuai dengan pencarian.'}
                      </td>
                    </tr>
                  ) : (
                    displayedBookings.map(b => (
                      <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
                          📅 {b.booking_date}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 600 }}>{b.booking_code || `#${b.id}`}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>{b.customer_name}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.82rem' }}>{b.court_name}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.82rem', fontWeight: 700, color: '#0f766e' }}>
                          {String(b.start_time || '').slice(0,5)} - {String(b.end_time || '').slice(0,5)}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#10b981' }}>
                          {b.status || 'Lunas'}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              const detail = await api.getBookingById(b.id);
                              if (detail.success) {
                                setWalkInSuccessTicket(detail.data);
                                const posEl = document.getElementById('section-pos');
                                if (posEl) posEl.scrollIntoView({ behavior: 'smooth' });
                              }
                            }}
                            style={{ padding: '0.38rem 0.8rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, color: '#0f766e' }}
                          >
                            Lihat PIN & Struk ➔
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        {/* SECTION 3: KONTROL PINTU MANUAL HIKVISION */}
        <div id="section-kontrol-pintu" style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Kontrol Buka Pintu Manual (Hikvision DS-K1T342MFX)
              </h2>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#f0fdf4', color: '#166534', padding: '3px 8px', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                ISAPI IOT ACTIVE
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1.25rem' }}>
              Digunakan oleh petugas kasir/resepsionis untuk membuka pintu lapangan secara jarak jauh melalui protokol ISAPI.
            </p>

            {doorStatusMsg && (
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                fontSize: '0.84rem',
                fontWeight: 600,
                marginBottom: '1.25rem'
              }}>
                {doorStatusMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
              {courts.map(c => (
                <div
                  key={c.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.85rem'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#0f766e', fontWeight: 700 }}>
                      {c.iot_device_id}
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                      {c.name}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoteOpenDoor(c.iot_device_id, c.name)}
                    style={{
                      padding: '0.6rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#0f766e',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <DoorOpen size={16} /> Buka Pintu Sekarang (ISAPI)
                  </button>
                </div>
              ))}
            </div>
          </div>
      </main>
    </div>
  );
}
