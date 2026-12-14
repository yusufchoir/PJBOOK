import React from 'react';
import { Plus } from 'lucide-react';

export default function FacilitiesTab({
  courts,
  iotDevices = [],
  setEditingCourt,
  setCourtForm,
  setCourtModalOpen,
  handleDeleteCourt
}) {
  return (
<div style={{
  background: '#ffffff',
  borderRadius: '16px',
  padding: '1.5rem',
  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
}}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
    <div>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
        Management Jenis Meeting Room
      </h2>
    </div>
    <button
      onClick={() => {
        setEditingCourt(null);
        setCourtForm({
          code: `CRT-${String(courts.length + 1).padStart(2, '0')}`,
          name: '',
          category: 'Meeting Room',
          hourly_rate: 150000,
          open_time: '07:00:00',
          close_time: '23:00:00',
          iot_device_id: iotDevices[0]?.id || '',
          description: '',
          image_url: '',
          images: [],
          status: 'ACTIVE'
        });
        setCourtModalOpen(true);
      }}
      style={{
        background: '#12233d',
        color: '#ffffff',
        border: 'none',
        padding: '0.55rem 1rem',
        borderRadius: '8px',
        fontSize: '0.8rem',
        fontWeight: 600,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem'
      }}
    >
      <Plus size={15} /> Tambah Jenis Lapangan
    </button>
  </div>

  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
          {['Kode', 'Nama Lapangan', 'Jenis / Kategori', 'Galeri Foto', 'Tarif / Jam', 'Jam Buka', 'Device Kontrol Pintu', 'Status', 'Aksi'].map(h => (
            <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {courts.map(c => {
          const photoList = Array.isArray(c.images) && c.images.length > 0 ? c.images : (c.image_url ? [c.image_url] : []);
          const linkedDevice = iotDevices.find(d => d.id === c.iot_device_id);
          const isDeviceOnline = linkedDevice && String(linkedDevice.status || '').toUpperCase() === 'ONLINE';
          return (
          <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>{c.code}</td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>{c.name}</td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', color: '#0284c7', fontWeight: 600 }}>{c.category}</td>
            <td style={{ padding: '0.8rem 0.6rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {photoList[0] ? (
                  <img src={photoList[0]} alt={c.name} style={{ width: '38px', height: '28px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                ) : (
                  <div style={{ width: '38px', height: '28px', borderRadius: '6px', background: '#f1f5f9', border: '1px dashed #cbd5e1' }} />
                )}
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>
                  {photoList.length} Foto
                </span>
              </div>
            </td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
              Rp {Number(c.hourly_rate).toLocaleString('id-ID')}
            </td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.8rem', color: '#475569' }}>
              {c.open_time.slice(0,5)} - {c.close_time.slice(0,5)}
            </td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.78rem' }}>
              {linkedDevice ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: isDeviceOnline ? '#10b981' : '#ef4444',
                      display: 'inline-block',
                      flexShrink: 0
                    }} />
                    <span>{linkedDevice.name}</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: '#0f766e', fontWeight: 600 }}>
                    {linkedDevice.id} • {linkedDevice.device_type || 'DOOR'}
                  </div>
                </div>
              ) : c.iot_device_id ? (
                <span style={{ fontFamily: 'monospace', color: '#0f766e', fontWeight: 600 }}>
                  {c.iot_device_id}
                </span>
              ) : (
                <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Belum terhubung</span>
              )}
            </td>
            <td style={{ padding: '0.8rem 0.6rem', fontSize: '0.78rem', fontWeight: 700, color: '#10b981' }}>
              {c.status}
            </td>
            <td style={{ padding: '0.8rem 0.6rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  onClick={() => {
                    setEditingCourt(c);
                    setCourtForm({
                      ...c,
                      iot_device_id: c.iot_device_id || '',
                      images: photoList,
                      image_url: photoList[0] || c.image_url || ''
                    });
                    setCourtModalOpen(true);
                  }}
                  style={{
                    padding: '0.3rem 0.6rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#0f172a',
                    fontSize: '0.74rem',
                    cursor: 'pointer'
                  }}
                >
                  Edit Harga / Info
                </button>
                {courts.length > 1 && (
                  <button
                    onClick={() => handleDeleteCourt(c)}
                    style={{
                      padding: '0.3rem 0.6rem',
                      borderRadius: '6px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '0.74rem',
                      cursor: 'pointer'
                    }}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </td>
          </tr>
          );
        })}
      </tbody>
    </table>
  </div>
</div>
  );
}
