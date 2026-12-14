import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function SuperAdminLogin() {
  const { login } = useAuth();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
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
      }
    } catch (err) {
      setLoginError('Gagal terhubung ke server.');
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f1e36 0%, #12233d 60%, #1e3a5f 100%)',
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
            background: '#e0f2fe',
            color: '#0369a1',
            fontSize: '0.7rem',
            fontWeight: 800,
            padding: '0.2rem 0.65rem',
            borderRadius: '999px',
            marginBottom: '0.5rem',
            letterSpacing: '0.05em'
          }}>
            PORTAL KHUSUS SUPER ADMIN
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Executive Super Admin
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.35rem' }}>
            Halaman ini terpisah dari Admin Kasir &amp; Customer agar pengelolaan data master dan laporan tidak rancu.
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

        <form onSubmit={handleSuperAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
              EMAIL SUPER ADMIN
            </label>
            <input
              type="email"
              required
              placeholder="superadmin@patrabooking.com"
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
              background: '#0f1e36',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              marginTop: '0.25rem'
            }}
          >
            {loginLoading ? 'Memverifikasi...' : 'Masuk ke Dashboard Super Admin'}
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
          <a href="/admin" style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
            Portal Admin Kasir ↗
          </a>
          <a href="/" style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}>
            Web Customer ↗
          </a>
        </div>
      </div>
    </div>
  );
}
