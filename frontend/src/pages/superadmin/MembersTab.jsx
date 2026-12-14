import React from 'react';
import { Plus, Search } from 'lucide-react';

export default function MembersTab({
  members,
  memberSearchQuery,
  setMemberSearchQuery,
  setEditingMember,
  setMemberForm,
  setMemberModalOpen,
  handleRenewMember,
  handleDeleteMember,
  handleOpenMemberQris
}) {
  return (
<div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
  {/* Header Card & Top Metrics */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
    border: '1px solid #e2e8f0'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Peserta Member Berlangganan Perbulan
          </h2>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            background: '#e0f2fe',
            color: '#0369a1',
            padding: '3px 9px',
            borderRadius: '999px',
            letterSpacing: '0.04em'
          }}>
            HARGA TETAP / BULAN (FIXED RATE)
          </span>
        </div>
        <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.35rem', marginBottom: 0 }}>
          Kelola peserta yang berlangganan bulanan dengan tarif flat tidak berubah. Pembayaran member menggunakan QRIS Dinamis &amp; akses pintu via QR Code Hikvision.
        </p>
      </div>

      <button
        onClick={() => {
          setEditingMember(null);
          setMemberForm({
            name: '',
            phone: '',
            email: '',
            package_name: 'Meeting Room Reguler',
            monthly_price: 850000,
            court_id: 1,
            pin_code: String(Math.floor(100000 + Math.random() * 900000)),
            start_date: new Date().toISOString().split('T')[0],
            notes: 'Langganan bulanan harga flat tetap'
          });
          setMemberModalOpen(true);
        }}
        style={{
          background: 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
          color: '#ffffff',
          border: 'none',
          padding: '0.65rem 1.25rem',
          borderRadius: '10px',
          fontSize: '0.84rem',
          fontWeight: 700,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          boxShadow: '0 4px 14px rgba(13, 148, 136, 0.25)'
        }}
      >
        <Plus size={16} /> Tambah Member Baru
      </button>
    </div>

    {/* 3 Metric Cards */}
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '1rem',
      paddingTop: '1rem',
      borderTop: '1px solid #f1f5f9'
    }}>
      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>TOTAL MEMBER TERDAFTAR</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
          {members.length} Member
        </div>
      </div>
      <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
        <div style={{ fontSize: '0.74rem', color: '#166534', fontWeight: 700 }}>MEMBER AKTIF BERLANGGANAN</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803d', marginTop: '0.2rem' }}>
          {members.filter(m => m.status === 'ACTIVE').length} Aktif
        </div>
      </div>
      <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
        <div style={{ fontSize: '0.74rem', color: '#1e40af', fontWeight: 700 }}>POTENSI PENDAPATAN BULANAN (FLAT)</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1d4ed8', marginTop: '0.2rem' }}>
          Rp {members.filter(m => m.status === 'ACTIVE').reduce((sum, m) => sum + Number(m.monthly_price || 0), 0).toLocaleString('id-ID')}
        </div>
      </div>
    </div>
  </div>

  {/* Paket Member Tetap Cards (Paket Tetap / Bulan) */}
  <div style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1rem'
  }}>
    <div style={{
      background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
      borderRadius: '16px',
      padding: '1.25rem',
      border: '1px solid #86efac',
      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.08)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#166534', background: '#dcfce7', padding: '2px 8px', borderRadius: '6px' }}>
          PAKET STANDAR
        </span>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Langganan 1 Bulan</span>
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0.5rem 0 0.2rem' }}>
        Meeting Room Reguler
      </h3>
      <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#059669', margin: '0.4rem 0' }}>
        Rp 850.000 <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b' }}>/ bulan (Harga Tetap)</span>
      </div>
      <ul style={{ fontSize: '0.78rem', color: '#475569', paddingLeft: '1.1rem', margin: '0.5rem 0', lineHeight: 1.6 }}>
        <li>Akses rutin ke Meeting Room Reguler selama 30 hari</li>
        <li>Akses pintu otomatis via QR Code di Terminal Hikvision</li>
        <li>Pembayaran mudah menggunakan QRIS Dinamis (harga flat bulanan)</li>
      </ul>
    </div>

    <div style={{
      background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
      borderRadius: '16px',
      padding: '1.25rem',
      border: '1px solid #93c5fd',
      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.08)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1e40af', background: '#dbeafe', padding: '2px 8px', borderRadius: '6px' }}>
          PAKET VIP PRIORITAS
        </span>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Langganan 1 Bulan</span>
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0.5rem 0 0.2rem' }}>
        Meeting Room VIP
      </h3>
      <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#2563eb', margin: '0.4rem 0' }}>
        Rp 1.250.000 <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b' }}>/ bulan (Harga Tetap)</span>
      </div>
      <ul style={{ fontSize: '0.78rem', color: '#475569', paddingLeft: '1.1rem', margin: '0.5rem 0', lineHeight: 1.6 }}>
        <li>Akses prioritas penuh sesi malam &amp; akhir pekan</li>
        <li>Akses QR Code VIP aktif 24 jam di Terminal Hikvision</li>
        <li>Fasilitas prioritas &amp; pembayaran QRIS Dinamis</li>
      </ul>
    </div>
  </div>

  {/* Member Table & Search Toolbar */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
    border: '1px solid #e2e8f0'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
      <div style={{ position: 'relative', width: '280px' }}>
        <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
        <input
          type="text"
          placeholder="Cari nama, kode member, no. HP..."
          value={memberSearchQuery}
          onChange={(e) => setMemberSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '0.55rem 0.75rem 0.55rem 2.2rem',
            borderRadius: '9px',
            border: '1px solid #cbd5e1',
            fontSize: '0.8rem',
            outline: 'none'
          }}
        />
      </div>

      <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
        Menampilkan <strong>{members.length}</strong> Member Terdaftar
      </div>
    </div>

    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#f8fafc' }}>
            {['Kode Member', 'Nama Peserta', 'Kontak Telegram / Email', 'Paket Langganan', 'Tarif Flat / Bulan', 'Masa Aktif Langganan', 'Akses Pintu', 'Status', 'Aksi'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#475569', fontWeight: 700 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {members.length === 0 ? (
            <tr>
              <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8', fontSize: '0.85rem' }}>
                Belum ada member berlangganan. Klik "Tambah Member Baru" di atas untuk mendaftarkan peserta.
              </td>
            </tr>
          ) : (
            members
              .filter(m => {
                if (!memberSearchQuery.trim()) return true;
                const q = memberSearchQuery.toLowerCase();
                return (m.name || '').toLowerCase().includes(q) ||
                  (m.member_code || '').toLowerCase().includes(q) ||
                  (m.phone || '').includes(q);
              })
              .map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 800, color: '#0369a1' }}>
                    {m.member_code}
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                    {m.name}
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.78rem', color: '#475569' }}>
                    <div>📱 {m.phone}</div>
                    {m.email && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>✉️ {m.email}</div>}
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
                    {m.package_name}
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.84rem', fontWeight: 800, color: '#059669' }}>
                    Rp {Number(m.monthly_price || 0).toLocaleString('id-ID')}
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.78rem', color: '#334155' }}>
                    <div>Mulai: <strong>{m.start_date}</strong></div>
                    <div>Sampai: <strong style={{ color: new Date(m.end_date) < new Date() ? '#dc2626' : '#166534' }}>{m.end_date}</strong></div>
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem' }}>
                    <span style={{
                      fontFamily: 'monospace',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      background: '#f1f5f9',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1'
                    }}>
                      QR Code ({m.member_code})
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem' }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '6px',
                      background: m.status === 'ACTIVE' ? '#dcfce7' : '#fee2e2',
                      color: m.status === 'ACTIVE' ? '#15803d' : '#b91c1c'
                    }}>
                      {m.status === 'ACTIVE' ? 'AKTIF' : 'KADALUARSA'}
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 0.6rem' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {handleOpenMemberQris && (
                        <button
                          type="button"
                          onClick={() => handleOpenMemberQris(m)}
                          title="Tampilkan QRIS Pembayaran Member"
                          style={{
                            padding: '0.3rem 0.55rem',
                            borderRadius: '6px',
                            border: '1px solid #bae6fd',
                            background: '#f0f9ff',
                            color: '#0369a1',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Bayar QRIS
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRenewMember(m.id, m.name)}
                        title="Perpanjang langganan 1 bulan ke depan"
                        style={{
                          padding: '0.3rem 0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #bbf7d0',
                          background: '#f0fdf4',
                          color: '#166534',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        +1 Bln
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(m);
                          setMemberForm(m);
                          setMemberModalOpen(true);
                        }}
                        style={{
                          padding: '0.3rem 0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          background: '#f8fafc',
                          color: '#0f172a',
                          fontSize: '0.72rem',
                          cursor: 'pointer'
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMember(m.id, m.name)}
                        style={{
                          padding: '0.3rem 0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '0.72rem',
                          cursor: 'pointer'
                        }}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
          )}
        </tbody>
      </table>
    </div>
  </div>
</div>
  );
}
