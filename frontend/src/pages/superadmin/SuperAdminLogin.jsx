import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogIn, Eye, EyeOff, MapPin, ExternalLink } from 'lucide-react';

export default function SuperAdminLogin() {
  const { login } = useAuth();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleSuperAdminLogin = async (e) => {
    if (e) e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await login(loginEmail, loginPassword);
      if (!res.success) {
        setLoginError(res.message || 'Login Super Admin gagal.');
      } else if (res.user && res.user.role !== 'SUPER_ADMIN') {
        setLoginError('Akun ini tidak memiliki hak akses Super Admin.');
      }
    } catch (err) {
      setLoginError('Gagal terhubung ke server.');
    } finally {
      setLoginLoading(false);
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
        <div
          className="glass-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            padding: '2.25rem 2rem',
            borderTop: '4px solid #0f2942'
          }}
        >
            {/* 1. LOGO & 2. TEXT SELAMAT DATANG */}
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.65rem'
                }}
              >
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
              <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                Portal Super Admin
              </p>
            </div>

            {loginError && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '0.75rem',
                  fontSize: '0.85rem',
                  color: '#b91c1c'
                }}
              >
                {loginError}
              </div>
            )}

            {/* FORM LOGIN EMAIL & PASSWORD */}
            <form onSubmit={handleSuperAdminLogin}>
              <div className="form-group">
                <label className="form-label">EMAIL</label>
                <input
                  type="email"
                  required
                  className="form-input"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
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
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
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
                disabled={loginLoading}
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '0.25rem' }}
              >
                <LogIn size={18} />
                {loginLoading ? 'Memverifikasi...' : 'Login'}
              </button>
            </form>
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
    </div>
  );
}
