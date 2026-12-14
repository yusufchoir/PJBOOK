import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { LogOut } from 'lucide-react';

export default function Navbar({
  activePage,
  setActivePage,
  selectedCategory = 'All',
  setSelectedCategory
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const [categories, setCategories] = useState(['All', 'Padel']);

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
                  onClick={() => setSelectedCategory(cat)}
                  className={`btn ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'} btn-sm`}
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

        {/* Right Group: Customer Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
    </header>
  );
}
