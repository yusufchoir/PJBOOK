import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { LogOut, BookOpen, Settings, History } from 'lucide-react';
import ManualBookModal from './ManualBookModal';
import CustomerSettingsModal from './CustomerSettingsModal';

export default function Navbar({
  activePage,
  setActivePage,
  selectedCategory = 'All',
  setSelectedCategory
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const [categories, setCategories] = useState(['All', 'Padel']);
  const [manualBookOpen, setManualBookOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.getCourts().then((res) => {
      if (res?.success && Array.isArray(res.data)) {
        const unique = Array.from(new Set(res.data.map(c => c.category).filter(Boolean)));
        setCategories(['All', ...unique]);
      }
    }).catch(() => {});
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <header style={{
      background: 'rgba(255, 255, 255, 0.92)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-subtle)',
      boxShadow: '0 2px 12px rgba(15, 41, 66, 0.05)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '0.9rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.5rem'
      }}>
        {/* Left Group: Category Menu */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1.75rem',
          flexWrap: 'wrap'
        }}>
          {/* Menu Kategori Lapangan */}
          {isAuthenticated && setSelectedCategory && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              flexWrap: 'wrap'
            }}>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    if (setActivePage) setActivePage('booking');
                  }}
                  className={`btn ${activePage !== 'history' && selectedCategory === cat ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  style={{
                    padding: '0.55rem 1.1rem',
                    fontSize: '0.86rem',
                    borderRadius: '999px'
                  }}
                >
                  {cat === 'All' ? 'Semua Meeting' : cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Group: History, Manual Book, Setting & Customer Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActivePage && setActivePage(activePage === 'history' ? 'booking' : 'history')}
            title="Lihat History Transaksi Saya"
            style={{
              padding: '0.48rem 0.9rem',
              borderRadius: '999px',
              border: activePage === 'history' ? '1px solid #0f2942' : '1px solid #cbd5e1',
              background: activePage === 'history' ? '#0f2942' : '#ffffff',
              color: activePage === 'history' ? '#ffffff' : '#0f172a',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <History size={15} />
            <span>History Transaksi</span>
          </button>
          <button
            type="button"
            onClick={() => setManualBookOpen(true)}
            title="Buka Panduan Cara Order"
            style={{
              padding: '0.48rem 0.9rem',
              borderRadius: '999px',
              border: '1px solid #bfdbfe',
              background: '#eff6ff',
              color: '#1e40af',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <BookOpen size={15} />
            <span>Manual Book</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Setting Akun (Password, WhatsApp, Alamat)"
            style={{
              padding: '0.48rem 0.9rem',
              borderRadius: '999px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Settings size={15} />
            <span>Setting</span>
          </button>
          {isAuthenticated && user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  {user.name}
                </div>
                <div style={{ fontSize: '0.7rem' }}>
                  <span className="badge badge-success">PELANGGAN</span>
                </div>
              </div>
              <button
                onClick={logout}
                className="btn btn-secondary btn-sm"
                title="Keluar Akun Pelanggan"
                style={{ padding: '0.5rem' }}
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
      <ManualBookModal open={manualBookOpen} onClose={() => setManualBookOpen(false)} />
      <CustomerSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
