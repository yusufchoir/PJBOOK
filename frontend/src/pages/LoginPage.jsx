import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, LogIn, UserPlus, Mail, Lock, User, Phone, Sparkles, CheckCircle2, Eye, EyeOff, BookOpen, MapPin, ExternalLink } from 'lucide-react';
import ManualBookModal from '../components/ManualBookModal';

export default function LoginPage({ onSuccess }) {
  const { login, register, loginWithGoogle } = useAuth();

  // Mode: 'LOGIN' | 'REGISTER' | 'GOOGLE'
  const [authMode, setAuthMode] = useState('LOGIN');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);

  // Google Modal / Picker state
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googlePhone, setGooglePhone] = useState('081299887766');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [manualBookOpen, setManualBookOpen] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await login(email, password);
      if (res.success) {
        if (onSuccess) onSuccess(res.user);
      } else {
        setErrorMsg(res.message || 'Login gagal.');
      }
    } catch (err) {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await register({ name, email, password, phone });
      if (res.success) {
        setPassword('');
        setName('');
        setPhone('');
        setAuthMode('LOGIN');
        setSuccessMsg('Registrasi berhasil! Silakan login menggunakan email dan password yang sudah didaftarkan.');
      } else {
        setErrorMsg(res.message || 'Registrasi gagal.');
      }
    } catch (err) {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAccountSelect = async (selectedEmail, selectedName, selectedPhone = '081299887766') => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await loginWithGoogle({
        email: selectedEmail,
        name: selectedName,
        phone: selectedPhone
      });
      if (res.success) {
        if (onSuccess) onSuccess(res.user);
      } else {
        setErrorMsg(res.message || 'Gagal masuk dengan Google.');
      }
    } catch (err) {
      setErrorMsg('Gagal menghubungi server Google Auth.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await login(demoEmail, 'admin123');
      if (res.success && onSuccess) {
        onSuccess(res.user);
      } else if (!res.success) {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg-wrapper">
      <div className="login-bg-image" aria-hidden="true" />
      <div className="login-bg-overlay" aria-hidden="true" />
      <div className="login-brand-corner">
        <img src="/logo-patrajasa.png" alt="Patra Jasa" />
      </div>
      <div className="login-card-container">
        <div className="glass-card" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          padding: '2.25rem 2rem',
          borderTop: '4px solid #0f2942'
        }}>
        
        {/* 1. LOGO & 2. TEXT SELAMAT DATANG */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 0.65rem'
          }}>
            <img
              src="/logo-pjbooking.png"
              alt="PJBOOKING"
              style={{
                maxWidth: '210px',
                width: '100%',
                height: 'auto',
                objectFit: 'contain'
              }}
            />
          </div>
          <h2 style={{ color: '#0f2942', fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
            Selamat Datang
          </h2>
        </div>

        {/* 3. LOGIN AKUN & 4. REGISTRASI */}
        <div style={{
          display: 'flex',
          gap: '0.35rem',
          background: '#f1f5f9',
          border: '1px solid #e2e8f0',
          padding: '0.3rem',
          borderRadius: '11px'
        }}>
          <button
            type="button"
            onClick={() => { setAuthMode('LOGIN'); setErrorMsg(''); }}
            style={{
              flex: 1,
              padding: '0.58rem',
              borderRadius: '8px',
              border: 'none',
              background: authMode === 'LOGIN' ? 'var(--primary)' : 'transparent',
              color: authMode === 'LOGIN' ? '#ffffff' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: authMode === 'LOGIN' ? '0 2px 6px rgba(15, 41, 66, 0.2)' : 'none',
              transition: 'var(--transition)'
            }}
          >
            Login Akun
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('REGISTER'); setErrorMsg(''); }}
            style={{
              flex: 1,
              padding: '0.58rem',
              borderRadius: '8px',
              border: 'none',
              background: authMode === 'REGISTER' ? 'var(--primary)' : 'transparent',
              color: authMode === 'REGISTER' ? '#ffffff' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: authMode === 'REGISTER' ? '0 2px 6px rgba(15, 41, 66, 0.2)' : 'none',
              transition: 'var(--transition)'
            }}
          >
            Registrasi
          </button>
        </div>

        {/* 5. OPSI LOGIN GOOGLE */}
        <button
          type="button"
          onClick={() => setAuthMode(authMode === 'GOOGLE' ? 'LOGIN' : 'GOOGLE')}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            borderRadius: '11px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#0f172a',
            fontWeight: 600,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.65rem',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
            transition: 'var(--transition)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          <span>Login dengan Google</span>
        </button>

        {successMsg && (
          <div style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: '10px',
            padding: '0.75rem',
            fontSize: '0.84rem',
            color: '#047857',
            fontWeight: 600
          }}>
            ✓ {successMsg}
          </div>
        )}

        {errorMsg && (
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '0.75rem',
            fontSize: '0.85rem',
            color: '#b91c1c'
          }}>
            {errorMsg}
          </div>
        )}

        {/* PANEL 1: GOOGLE SIGN-IN ACCOUNT PICKER */}
        {authMode === 'GOOGLE' && (
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '1.1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f2942' }}>
              Pilih Akun Google untuk Masuk ke Booking:
            </div>

            {/* Instant Google Accounts */}
            {[
              { name: 'Tomi Saputra', email: 'tomi.saputra@gmail.com', phone: '081299887766' },
              { name: 'Budi Santoso', email: 'budi@gmail.com', phone: '08135551234' }
            ].map(acc => (
              <div
                key={acc.email}
                onClick={() => handleGoogleAccountSelect(acc.email, acc.name, acc.phone)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: '#0f2942',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.85rem'
                  }}>
                    {acc.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>{acc.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{acc.email}</div>
                  </div>
                </div>
                <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>Pilih ➔</span>
              </div>
            ))}

            {/* Custom Gmail Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!googleEmail) return;
                handleGoogleAccountSelect(
                  googleEmail,
                  googleName || googleEmail.split('@')[0],
                  googlePhone
                );
              }}
              style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
            >
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Atau ketik alamat Email Google Anda sendiri:
              </div>
              <input
                type="text"
                className="form-input"
                placeholder="Nama Anda (contoh: Andi Pratama)"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
              />
              <input
                type="email"
                required
                className="form-input"
                placeholder="nama.anda@gmail.com"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
              />
              <button type="submit" disabled={loading} className="btn btn-primary btn-sm">
                {loading ? 'Memproses...' : 'Masuk dengan Email Google Ini'}
              </button>
            </form>
          </div>
        )}

        {/* PANEL 2: LOGIN EMAIL & PASSWORD */}
        {authMode === 'LOGIN' && (
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label className="form-label">EMAIL</label>
              <input
                type="email"
                required
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">PASSWORD</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="form-input"
                  style={{ paddingRight: '2.75rem' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  style={{
                    position: 'absolute',
                    right: '0.7rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.25rem'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.25rem' }}
            >
              <LogIn size={18} />
              {loading ? 'Memverifikasi...' : 'Login'}
            </button>
          </form>
        )}

        {/* PANEL 3: REGISTRASI AKUN CUSTOMER BARU */}
        {authMode === 'REGISTER' && (
          <form onSubmit={handleRegisterSubmit}>
            <div className="form-group">
              <label className="form-label">NAMA LENGKAP PELANGGAN *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="Contoh: Tomi Saputra"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">ALAMAT EMAIL / GMAIL *</label>
              <input
                type="email"
                required
                className="form-input"
                placeholder="Contoh: tomi@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">NOMOR WHATSAPP (UNTUK KIRIM QR CODE) *</label>
              <input
                type="tel"
                required
                className="form-input"
                placeholder="Contoh: 081299887766"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">BUAT PASSWORD (MIN. 6 KARAKTER) *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="form-input"
                  style={{ paddingRight: '2.75rem' }}
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  style={{
                    position: 'absolute',
                    right: '0.7rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.25rem'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.25rem' }}
            >
              <UserPlus size={18} />
              {loading ? 'Mendaftarkan...' : 'Registrasi'}
            </button>
          </form>
        )}

        {/* Tombol Manual Book / Panduan Cara Order */}
        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', marginTop: '0.15rem' }}>
          <button
            type="button"
            onClick={() => setManualBookOpen(true)}
            style={{
              width: '100%',
              padding: '0.68rem 1rem',
              borderRadius: '10px',
              border: '1px solid #bfdbfe',
              background: '#eff6ff',
              color: '#1e40af',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <BookOpen size={16} />
            <span>Manual Book — Panduan Cara Order</span>
          </button>
        </div>

        </div>
      </div>
      <footer className="login-footer-address">
        <div className="login-footer-address-main">
          <span className="login-footer-pin" aria-hidden="true">
            <MapPin size={14} />
          </span>
          <span className="login-footer-text">
            <strong className="login-footer-label">Alamat Kantor:</strong>{' '}
            Jl. Medan Merdeka Timur No. 11–13, RT.6/RW.1, Gambir, Kecamatan Gambir, Kota Jakarta Pusat, DKI Jakarta 10110
          </span>
        </div>
        <a
          href="https://maps.google.com/?q=Jl.+Medan+Merdeka+Timur+No.+11-13,+Gambir,+Jakarta+Pusat+10110"
          target="_blank"
          rel="noopener noreferrer"
          className="login-footer-map-link"
        >
          <span>Lihat Peta</span>
          <ExternalLink size={12} />
        </a>
      </footer>
      <ManualBookModal open={manualBookOpen} onClose={() => setManualBookOpen(false)} />
    </div>
  );
}
