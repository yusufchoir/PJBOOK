import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ShieldCheck, LogIn, UserPlus, Mail, Lock, User, Phone, Sparkles, CheckCircle2 } from 'lucide-react';

export default function LoginPage({ onSuccess }) {
  const { login, register, loginWithGoogle } = useAuth();

  // Mode: 'LOGIN' | 'REGISTER' | 'GOOGLE'
  const [authMode, setAuthMode] = useState('LOGIN');
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    let active = true;
    api.getStatus()
      .then((res) => {
        if (active && res && typeof res.demoMode === 'boolean') {
          setDemoMode(res.demoMode);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Google Modal / Picker state
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googlePhone, setGooglePhone] = useState('081299887766');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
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
    try {
      const res = await register({ name, email, password, phone });
      if (res.success) {
        if (onSuccess) onSuccess(res.user);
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
    <div style={{ maxWidth: '480px', margin: '1.5rem auto', width: '100%' }}>
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', padding: '2rem' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '0.5rem 0.85rem',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 0.85rem',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)'
          }}>
            <img
              src="/logo-pjbooking.png"
              alt="PJBOOKING"
              style={{
                maxWidth: '230px',
                width: '100%',
                height: 'auto',
                objectFit: 'contain'
              }}
            />
          </div>
          <h2>Selamat Datang di PJBOOKING</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Silakan <strong>Login Email</strong> atau <strong>Registrasi Akun</strong> untuk melakukan Booking Lapangan.
          </p>
        </div>

        {/* Google Sign-In Button (Hanya tampil saat demoMode aktif) */}
        {demoMode && (
        <button
          type="button"
          onClick={() => setAuthMode(authMode === 'GOOGLE' ? 'LOGIN' : 'GOOGLE')}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: '#ffffff',
            color: '#0f172a',
            fontWeight: 700,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.65rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          <span>Lanjutkan dengan Email Google (Demo)</span>
        </button>
        )}

        {/* Mode Switch Tabs (Login vs Registrasi) */}
        <div style={{ display: 'flex', gap: '0.4rem', background: '#090d16', padding: '0.3rem', borderRadius: '10px' }}>
          <button
            type="button"
            onClick={() => { setAuthMode('LOGIN'); setErrorMsg(''); }}
            style={{
              flex: 1,
              padding: '0.55rem',
              borderRadius: '8px',
              border: 'none',
              background: authMode === 'LOGIN' ? 'var(--primary)' : 'transparent',
              color: authMode === 'LOGIN' ? '#fff' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            Login Akun
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('REGISTER'); setErrorMsg(''); }}
            style={{
              flex: 1,
              padding: '0.55rem',
              borderRadius: '8px',
              border: 'none',
              background: authMode === 'REGISTER' ? 'var(--primary)' : 'transparent',
              color: authMode === 'REGISTER' ? '#fff' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            Registrasi Pelanggan Baru
          </button>
        </div>

        {errorMsg && (
          <div style={{
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: '10px',
            padding: '0.75rem',
            fontSize: '0.85rem',
            color: '#fb7185'
          }}>
            {errorMsg}
          </div>
        )}

        {/* PANEL 1: GOOGLE SIGN-IN ACCOUNT PICKER (Demo mode only) */}
        {demoMode && authMode === 'GOOGLE' && (
          <div style={{
            background: '#090d16',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '14px',
            padding: '1.1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff' }}>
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
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: '#4285F4',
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
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fff' }}>{acc.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{acc.email}</div>
                  </div>
                </div>
                <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Pilih ➔</span>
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
              style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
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
              <label className="form-label">EMAIL AKUN / GMAIL</label>
              <input
                type="email"
                required
                className="form-input"
                placeholder="contoh: budi@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">PASSWORD</label>
              <input
                type="password"
                required
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.25rem' }}
            >
              <LogIn size={18} />
              {loading ? 'Memverifikasi...' : 'Masuk ke Halaman Booking'}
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
              <label className="form-label">NO. HP / KONTAK TELEGRAM (UNTUK NOTIFIKASI TIKET) *</label>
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
              <input
                type="password"
                required
                minLength={6}
                className="form-input"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.25rem' }}
            >
              <UserPlus size={18} />
              {loading ? 'Mendaftarkan Akun...' : 'Daftar & Masuk ke Halaman Booking'}
            </button>
          </form>
        )}

        {/* Quick Demo One-Click Login (Hanya tampil saat demoMode aktif) */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          {demoMode && (
            <>
              <div style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '0.6rem',
                textAlign: 'center',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem'
              }}>
                <Sparkles size={13} style={{ color: 'var(--accent-amber)' }} />
                Akses Cepat Demo (1-Klik)
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('budi@gmail.com')}
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'space-between', padding: '0.55rem 0.85rem' }}
                >
                  <span>🏸 <strong>Customer Demo</strong> (budi@gmail.com)</span>
                  <span className="badge badge-success">CUSTOMER</span>
                </button>
              </div>
            </>
          )}

          <div style={{
            paddingTop: demoMode ? '0.65rem' : '0',
            borderTop: demoMode ? '1px dashed rgba(255,255,255,0.1)' : 'none',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem'
          }}>
            <a
              href="/admin"
              style={{ color: '#2dd4bf', textDecoration: 'none', fontWeight: 600 }}
            >
              👔 Buka Portal Admin Kasir ↗
            </a>
            <a
              href="/superadmin"
              style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}
            >
              👑 Buka Portal Super Admin ↗
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
