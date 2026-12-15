import React, { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';

export default function UsersTab({
  user,
  staffUsers,
  setUserModalOpen,
  setEditingUser,
  setUserForm,
  handleDeleteUser
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const safeUsers = Array.isArray(staffUsers) ? staffUsers : [];
  const filteredUsers = safeUsers.filter((u) => {
    if (roleFilter !== 'ALL' && String(u.role || '').toUpperCase() !== roleFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const name = String(u.name || '').toLowerCase();
    const phone = String(u.phone || '').toLowerCase();
    const email = String(u.email || '').toLowerCase();
    const role = String(u.role || '').toLowerCase();
    const idStr = String(u.id || '');
    return name.includes(q) || phone.includes(q) || email.includes(q) || role.includes(q) || idStr.includes(q);
  });

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.5rem',
      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Manajemen Pengguna &amp; Staf Admin
          </h2>
          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.15rem' }}>
            Kelola akun Super Admin, Staff Kasir, dan Pelanggan terdaftar.
          </div>
        </div>
        <button
          onClick={() => {
            if (setEditingUser) setEditingUser(null);
            if (setUserForm) setUserForm({ name: '', email: '', password: '', role: 'ADMIN', phone: '' });
            setUserModalOpen(true);
          }}
          style={{
            background: '#12233d',
            color: '#ffffff',
            border: 'none',
            padding: '0.5rem 0.95rem',
            borderRadius: '8px',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          <Plus size={15} /> Tambah Pengguna
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.65rem',
        flexWrap: 'wrap',
        marginBottom: '1rem'
      }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '420px' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, nomor HP, email, atau role akses..."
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
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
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

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{
            padding: '0.52rem 0.75rem',
            borderRadius: '9px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#334155',
            cursor: 'pointer'
          }}
        >
          <option value="ALL">Semua Role ({safeUsers.length})</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN ({safeUsers.filter(u => u.role === 'SUPER_ADMIN').length})</option>
          <option value="ADMIN">ADMIN ({safeUsers.filter(u => u.role === 'ADMIN').length})</option>
          <option value="CUSTOMER">CUSTOMER ({safeUsers.filter(u => u.role === 'CUSTOMER').length})</option>
        </select>

        {(searchQuery || roleFilter !== 'ALL') && (
          <span style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
            Menampilkan {filteredUsers.length} dari {safeUsers.length} pengguna
          </span>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
              {['ID', 'Nama Lengkap', 'Email', 'Role Akses', 'Telepon', 'Aksi'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '0.65rem 0.5rem', fontSize: '0.76rem', color: '#64748b' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
                  Tidak ada pengguna yang cocok dengan pencarian <strong>"{searchQuery || roleFilter}"</strong>.
                </td>
              </tr>
            ) : (
              filteredUsers.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.8rem', color: '#64748b' }}>#{u.id}</td>
                <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a' }}>{u.name}</td>
                <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.82rem', color: '#475569' }}>{u.email}</td>
                <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.76rem', fontWeight: 700, color: '#0284c7' }}>{u.role}</td>
                <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.82rem', color: '#475569' }}>{u.phone || '-'}</td>
                <td style={{ padding: '0.7rem 0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (setEditingUser) setEditingUser(u);
                        if (setUserForm) {
                          setUserForm({
                            name: u.name || '',
                            email: u.email || '',
                            password: '',
                            role: u.role || 'CUSTOMER',
                            phone: u.phone || ''
                          });
                        }
                        setUserModalOpen(true);
                      }}
                      style={{
                        padding: '0.3rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        background: '#f8fafc',
                        color: '#0f172a',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Edit
                    </button>
                    {handleDeleteUser && Number(u.id) !== Number(user?.id) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        style={{
                          padding: '0.3rem 0.65rem',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
