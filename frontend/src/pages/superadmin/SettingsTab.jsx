import React from 'react';
import { Plus } from 'lucide-react';

export default function SettingsTab({
  user,
  staffUsers,
  iotLogs,
  setUserModalOpen,
  setEditingUser,
  setUserForm,
  handleDeleteUser
}) {
  return (
<div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
      <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
        Manajemen Pengguna & Staf Admin
      </h2>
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
          {staffUsers.map(u => (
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
          ))}
        </tbody>
      </table>
    </div>
  </div>

  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
      Log Akses Pintu Hikvision DS-K1T342MFX
    </h2>
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
            {['Waktu', 'Terminal Gate', 'Metode', 'Kredensial', 'Status', 'Pelanggan', 'Lapangan'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '0.65rem 0.5rem', fontSize: '0.76rem', color: '#64748b' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {iotLogs.map(log => (
            <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.78rem', color: '#64748b' }}>
                {new Date(log.accessed_at).toLocaleTimeString('id-ID')}
              </td>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.8rem', fontFamily: 'monospace', color: '#0f172a' }}>{log.device_id}</td>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.78rem', color: '#475569' }}>{log.access_method}</td>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.78rem', fontFamily: 'monospace', color: '#64748b' }}>{log.credential_used}</td>
              <td style={{
                padding: '0.7rem 0.5rem',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: log.status === 'GRANTED' ? '#10b981' : '#ef4444'
              }}>
                {log.status}
              </td>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.82rem', color: '#0f172a' }}>{log.customer_name || '-'}</td>
              <td style={{ padding: '0.7rem 0.5rem', fontSize: '0.8rem', color: '#475569' }}>{log.court_name || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
</div>
  );
}
