import React from 'react';
import { Bell, Plus } from 'lucide-react';

export default function SuperAdminModals({
  courtModalOpen,
  setCourtModalOpen,
  editingCourt,
  courtForm,
  setCourtForm,
  uploadingCourtImages,
  handleCourtImageUpload,
  handleSaveCourt,
  userModalOpen,
  setUserModalOpen,
  editingUser,
  setEditingUser,
  userForm,
  setUserForm,
  handleSaveUser,
  memberModalOpen,
  setMemberModalOpen,
  memberQrisModal,
  setMemberQrisModal,
  editingMember,
  memberForm,
  setMemberForm,
  courts,
  iotDevices = [],
  handleSaveMember,
  selectedNotif,
  setSelectedNotif,
  setActiveTab
}) {
  return (
    <>
{courtModalOpen && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: '1rem'
  }}>
    <div style={{
      maxWidth: '620px',
      width: '100%',
      maxHeight: '90vh',
      overflowY: 'auto',
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.5rem',
      color: '#0f172a',
      boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
    }}>
      <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', color: '#0f172a' }}>
        {editingCourt ? 'Edit Jenis Lapangan & Harga' : 'Tambah Jenis Lapangan & Harga'}
      </h3>
      <form onSubmit={handleSaveCourt} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.75rem' }}>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>KODE *</label>
            <input
              type="text"
              required
              placeholder="Contoh: FUTS-01"
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', textTransform: 'uppercase' }}
              value={courtForm.code}
              onChange={(e) => setCourtForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NAMA LAPANGAN *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Lapangan Futsal A"
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={courtForm.name}
              onChange={(e) => setCourtForm(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>JENIS LAPANGAN / KATEGORI *</label>
            <input
              type="text"
              required
              list="kategori-lapangan-list"
              placeholder="Pilih atau ketik jenis baru..."
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={courtForm.category}
              onChange={(e) => setCourtForm(prev => ({ ...prev, category: e.target.value }))}
            />
            <datalist id="kategori-lapangan-list">
              {Array.from(new Set(['Padel', 'Bulutangkis', 'Futsal', 'Tenis', 'Basket', 'Mini Soccer', 'Pickleball', ...courts.map(c => c.category).filter(Boolean)])).map(cat => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>TARIF / JAM (RP) *</label>
            <input
              type="number"
              required
              min="0"
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={courtForm.hourly_rate}
              onChange={(e) => setCourtForm(prev => ({ ...prev, hourly_rate: e.target.value }))}
            />
          </div>
        </div>

        {/* Upload Banyak Gambar Lapangan (> 5 Foto) */}
        <div style={{
          border: '1px dashed #94a3b8',
          borderRadius: '12px',
          padding: '0.85rem',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                GALERI FOTO LAPANGAN (BISA UPLOAD &gt; 5 GAMBAR)
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                Pilih banyak foto sekaligus atau tambahkan bertahap ({Array.isArray(courtForm.images) ? courtForm.images.length : 0} foto terpasang)
              </div>
            </div>
            <label style={{
              background: uploadingCourtImages ? '#64748b' : '#0284c7',
              color: '#ffffff',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: uploadingCourtImages ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}>
              <Plus size={14} /> {uploadingCourtImages ? 'Mengupload...' : 'Upload Gambar'}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingCourtImages}
                onChange={handleCourtImageUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {Array.isArray(courtForm.images) && courtForm.images.length > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
              gap: '0.6rem',
              marginTop: '0.5rem'
            }}>
              {courtForm.images.map((imgUrl, idx) => (
                <div key={`${imgUrl}-${idx}`} style={{
                  position: 'relative',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: idx === 0 ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: '#ffffff'
                }}>
                  <img
                    src={imgUrl}
                    alt={`Foto ${idx + 1}`}
                    style={{ width: '100%', height: '72px', objectFit: 'cover', display: 'block' }}
                  />
                  {idx === 0 ? (
                    <span style={{
                      position: 'absolute',
                      top: '4px',
                      left: '4px',
                      background: '#0284c7',
                      color: '#fff',
                      fontSize: '0.6rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: '4px'
                    }}>
                      Utama
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCourtForm(prev => {
                          const copy = [...prev.images];
                          const [picked] = copy.splice(idx, 1);
                          const next = [picked, ...copy];
                          return { ...prev, images: next, image_url: next[0] || '' };
                        });
                      }}
                      title="Jadikan Foto Utama"
                      style={{
                        position: 'absolute',
                        bottom: '4px',
                        left: '4px',
                        background: 'rgba(15, 23, 42, 0.78)',
                        color: '#fff',
                        border: 'none',
                        fontSize: '0.58rem',
                        padding: '2px 5px',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      Utama
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCourtForm(prev => {
                        const next = prev.images.filter((_, i) => i !== idx);
                        return { ...prev, images: next, image_url: next[0] || '' };
                      });
                    }}
                    title="Hapus Gambar"
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: 'none',
                      background: 'rgba(220, 38, 38, 0.9)',
                      color: '#fff',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '0.74rem', color: '#64748b', textAlign: 'center', padding: '0.6rem 0' }}>
              Belum ada foto lapangan. Klik "Upload Gambar" untuk memilih 1, 5, atau lebih banyak foto sekaligus.
            </div>
          )}
        </div>
        {/* Menu Integrasi Device Kontrol Buka Pintu */}
        <div style={{
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          padding: '0.85rem',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f172a' }}>
              INTEGRASI DEVICE KONTROL BUKA PINTU
            </label>
            <span style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              background: '#e0f2fe',
              color: '#0369a1',
              padding: '2px 8px',
              borderRadius: '999px'
            }}>
              {iotDevices.length} Device Tersedia
            </span>
          </div>
          <select
            style={{
              width: '100%',
              padding: '0.6rem 0.7rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.84rem',
              fontWeight: 500
            }}
            value={courtForm.iot_device_id || ''}
            onChange={(e) => setCourtForm(prev => ({ ...prev, iot_device_id: e.target.value }))}
          >
            <option value="">-- Tidak dihubungkan ke device pintu --</option>
            {iotDevices.map(dev => {
              const online = String(dev.status || '').toUpperCase() === 'ONLINE';
              return (
                <option key={dev.id} value={dev.id}>
                  {dev.name} ({dev.id}) — {dev.device_type || 'ACCESS DOOR'} • {dev.ip_address || 'LAN'}:{dev.isapi_port || 80} [{online ? 'ONLINE' : 'OFFLINE'}]
                </option>
              );
            })}
            {courtForm.iot_device_id && !iotDevices.some(d => d.id === courtForm.iot_device_id) && (
              <option value={courtForm.iot_device_id}>
                {courtForm.iot_device_id} (Device tersimpan)
              </option>
            )}
          </select>
          {(() => {
            const selectedDev = iotDevices.find(d => d.id === courtForm.iot_device_id);
            if (!selectedDev) {
              return (
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.4rem' }}>
                  Pilih perangkat access door yang sudah didaftarkan di menu Kontrol Buka Pintu (/admin).
                </div>
              );
            }
            const online = String(selectedDev.status || '').toUpperCase() === 'ONLINE';
            return (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.5rem 0.7rem',
                borderRadius: '8px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
                fontSize: '0.73rem'
              }}>
                <div style={{ color: '#334155' }}>
                  <strong>{selectedDev.device_type || 'ACCESS DOOR'}</strong> • {selectedDev.model || 'Access Terminal'} • {selectedDev.ip_address || 'LAN'}:{selectedDev.isapi_port || 80} • Pintu #{selectedDev.door_no || 1}
                </div>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: '6px',
                  background: online ? '#ecfdf5' : '#fef2f2',
                  color: online ? '#047857' : '#dc2626',
                  border: `1px solid ${online ? '#a7f3d0' : '#fecaca'}`
                }}>
                  ● {online ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
            );
          })()}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setCourtModalOpen(false)}
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            Batal
          </button>
          <button
            type="submit"
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: '#12233d', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{/* MODAL: CREATE STAFF */}
{userModalOpen && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: '1rem'
  }}>
    <div style={{
      maxWidth: '420px',
      width: '100%',
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.5rem',
      color: '#0f172a',
      boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
    }}>
      <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', color: '#0f172a' }}>
        {editingUser ? 'Edit Data Pengguna' : 'Tambah Pengguna / Staf Baru'}
      </h3>
      <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NAMA LENGKAP *</label>
          <input
            type="text"
            required
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={userForm.name}
            onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>EMAIL *</label>
          <input
            type="email"
            required
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={userForm.email}
            onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>ROLE AKSES *</label>
            <select
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={userForm.role}
              onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value }))}
            >
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>TELEPON / WHATSAPP</label>
            <input
              type="text"
              placeholder="0812..."
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={userForm.phone || ''}
              onChange={(e) => setUserForm(prev => ({ ...prev, phone: e.target.value }))}
            />
          </div>
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>
            {editingUser ? 'PASSWORD BARU (OPSIONAL)' : 'PASSWORD *'}
          </label>
          <input
            type="password"
            required={!editingUser}
            placeholder={editingUser ? 'Kosongkan jika tidak ingin diubah' : 'Minimal 6 karakter'}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={userForm.password}
            onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
          <button
            type="button"
            onClick={() => {
              setUserModalOpen(false);
              if (setEditingUser) setEditingUser(null);
            }}
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            Batal
          </button>
          <button
            type="submit"
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: '#12233d', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{/* MODAL: PEMBAYARAN QRIS DINAMIS MEMBER */}
{memberQrisModal && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.58)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 120,
    padding: '1rem'
  }}>
    <div style={{
      maxWidth: '430px',
      width: '100%',
      background: '#ffffff',
      borderRadius: '18px',
      padding: '1.5rem',
      color: '#0f172a',
      borderTop: '4px solid #0f2942',
      boxShadow: '0 24px 48px rgba(15, 23, 42, 0.25)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f2942' }}>
          {memberQrisModal.title}
        </h3>
        <button
          type="button"
          onClick={() => setMemberQrisModal(null)}
          style={{ border: 'none', background: '#f1f5f9', width: '28px', height: '28px', borderRadius: '50%', cursor: 'pointer', fontWeight: 700 }}
        >
          ×
        </button>
      </div>
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem', textAlign: 'center' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f2942', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
          QRIS • {memberQrisModal.qrisPayment.merchant_name || 'PJBOOKING (QRIS DUMMY)'}
        </div>
        {memberQrisModal.qrisPayment.qris_qr_url && (
          <img
            src={memberQrisModal.qrisPayment.qris_qr_url}
            alt="QRIS Pembayaran Member"
            style={{ width: '230px', height: '230px', objectFit: 'contain', display: 'block', margin: '0 auto', borderRadius: '10px', background: '#fff', padding: '6px', border: '1px solid #cbd5e1' }}
          />
        )}
        <div style={{ marginTop: '0.65rem', fontSize: '1.35rem', fontWeight: 800, color: '#0f2942' }}>
          Rp {Number(memberQrisModal.qrisPayment.amount || 0).toLocaleString('id-ID')}
        </div>
        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>
          Ref: {memberQrisModal.qrisPayment.ref_code}
        </div>
      </div>
      <div style={{ fontSize: '0.8rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.25rem', background: '#f8fafc', padding: '0.75rem', borderRadius: '10px' }}>
        <div>Member: <strong>{memberQrisModal.member?.name}</strong> ({memberQrisModal.member?.member_code})</div>
        <div>Paket: <strong>{memberQrisModal.member?.package_name}</strong></div>
        <div>Masa Aktif: <strong>{memberQrisModal.member?.start_date} s/d {memberQrisModal.member?.end_date}</strong></div>
      </div>
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button type="button" onClick={() => window.print()} style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}>
          Cetak QRIS
        </button>
        <button type="button" onClick={() => setMemberQrisModal(null)} style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: 'none', background: '#0f2942', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}>
          Selesai / Tutup
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL: TAMBAH / EDIT MEMBER BERLANGGANAN */}
{memberModalOpen && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: '1rem'
  }}>
    <div style={{
      maxWidth: '500px',
      width: '100%',
      background: '#ffffff',
      borderRadius: '16px',
      padding: '1.5rem',
      color: '#0f172a',
      boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
    }}>
      <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
        {editingMember ? 'Edit Data Member Berlangganan' : 'Tambah Member Baru (Langganan Bulanan)'}
      </h3>
      <form onSubmit={handleSaveMember} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NAMA LENGKAP MEMBER *</label>
          <input
            type="text"
            required
            placeholder="Contoh: Hendrawan Pratama"
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={memberForm.name}
            onChange={(e) => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NO. HP / TELEGRAM *</label>
            <input
              type="text"
              required
              placeholder="0812xxxxxxx"
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={memberForm.phone}
              onChange={(e) => setMemberForm(prev => ({ ...prev, phone: e.target.value }))}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>EMAIL (OPSIONAL)</label>
            <input
              type="email"
              placeholder="nama@gmail.com"
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={memberForm.email || ''}
              onChange={(e) => setMemberForm(prev => ({ ...prev, email: e.target.value }))}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>PILIH PAKET LANGGANAN *</label>
            <select
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={memberForm.package_name}
              onChange={(e) => {
                const pkg = e.target.value;
                const price = pkg.includes('VIP') ? 1250000 : 850000;
                setMemberForm(prev => ({ ...prev, package_name: pkg, monthly_price: price }));
              }}
            >
              <option value="Meeting Room Reguler">Meeting Room Reguler (Rp 850rb)</option>
              <option value="Meeting Room VIP">Meeting Room VIP (Rp 1.25jt)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>HARGA TETAP / BULAN (RP) *</label>
            <input
              type="number"
              required
              style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={memberForm.monthly_price}
              onChange={(e) => setMemberForm(prev => ({ ...prev, monthly_price: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>TANGGAL MULAI AKTIF *</label>
          <input
            type="date"
            required
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={memberForm.start_date}
            onChange={(e) => setMemberForm(prev => ({ ...prev, start_date: e.target.value }))}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>CATATAN / KETERANGAN</label>
          <input
            type="text"
            placeholder="Keterangan langganan member"
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            value={memberForm.notes || ''}
            onChange={(e) => setMemberForm(prev => ({ ...prev, notes: e.target.value }))}
          />
        </div>

        <div style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '8px',
          padding: '0.65rem 0.8rem',
          fontSize: '0.75rem',
          color: '#166534'
        }}>
          ℹ️ Akses QR Code member akan langsung didaftarkan ke memori 1 Pintu Utama Hikvision (10.2.11.20) dengan masa aktif 1 bulan penuh (tanpa PIN).
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setMemberModalOpen(false)}
            style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
          >
            Batal
          </button>
          <button
            type="submit"
            style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            Simpan Member
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{/* MODAL: POPUP PEMBERITAHUAN NOTIFIKASI */}
{selectedNotif && (
  <div
    onClick={() => setSelectedNotif(null)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.62)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200,
      padding: '1rem'
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        maxWidth: '500px',
        width: '100%',
        background: '#ffffff',
        borderRadius: '18px',
        overflow: 'hidden',
        color: '#0f172a',
        boxShadow: '0 24px 48px rgba(15, 23, 42, 0.35)',
        border: '1px solid #e2e8f0'
      }}
    >
      {/* Header Popup */}
      <div style={{
        padding: '1.15rem 1.35rem',
        background:
          selectedNotif.type === 'iot-denied'
            ? 'linear-gradient(135deg, #dc2626, #991b1b)'
            : selectedNotif.type === 'iot-success'
            ? 'linear-gradient(135deg, #059669, #065f46)'
            : selectedNotif.type === 'warning'
            ? 'linear-gradient(135deg, #d97706, #92400e)'
            : 'linear-gradient(135deg, #12233d, #1e3a8a)',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Bell size={20} color="#ffffff" />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.88 }}>
              Popup Pemberitahuan Sistem
            </div>
            <h3 style={{ margin: '0.15rem 0 0', fontSize: '1.02rem', fontWeight: 800, color: '#ffffff' }}>
              {selectedNotif.title}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSelectedNotif(null)}
          style={{
            background: 'rgba(255,255,255,0.16)',
            border: 'none',
            color: '#ffffff',
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            fontWeight: 800,
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}
        >
          ✕
        </button>
      </div>

      {/* Body Popup */}
      <div style={{ padding: '1.35rem' }}>
        {selectedNotif.bookingObj ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '0.95rem 1rem',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem'
            }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>KODE BOOKING</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', fontFamily: 'monospace', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.booking_code}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>STATUS PEMBAYARAN</div>
                <div style={{
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  marginTop: '0.15rem',
                  color: selectedNotif.bookingObj.status === 'PENDING' ? '#d97706' : '#059669'
                }}>
                  {selectedNotif.bookingObj.status === 'PENDING' ? 'MENUNGGU PEMBAYARAN' : selectedNotif.bookingObj.status}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>NAMA PELANGGAN</div>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.customer_name || 'Pelanggan Walk-In'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>FASILITAS LAPANGAN</div>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1d4ed8', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.court_name}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>TANGGAL & JAM MAIN</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.booking_date} • {String(selectedNotif.bookingObj.start_time || '').slice(0, 5)} - {String(selectedNotif.bookingObj.end_time || '').slice(0, 5)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>TOTAL BIAYA</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f766e', marginTop: '0.15rem' }}>
                  Rp {Number(selectedNotif.bookingObj.total_price || 0).toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            {/* Info PIN & QR Smart Gate */}
            <div style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem'
            }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1e40af' }}>PIN AKSES SMART GATE HIKVISION</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1d4ed8', letterSpacing: '0.15em', fontFamily: 'monospace', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.access_pin || '-'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1e40af' }}>METODE BAYAR</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedNotif.bookingObj.payment_method || 'QRIS / Tunai'}
                </div>
              </div>
            </div>
          </div>
        ) : selectedNotif.iotObj ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{
              background: (selectedNotif.iotObj.status || selectedNotif.iotObj.access_status) === 'GRANTED' ? '#f0fdf4' : '#fef2f2',
              border: `1px solid ${(selectedNotif.iotObj.status || selectedNotif.iotObj.access_status) === 'GRANTED' ? '#bbf7d0' : '#fecaca'}`,
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>STATUS AKSES PINTU HIKVISION</div>
                <div style={{
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  marginTop: '0.15rem',
                  color: (selectedNotif.iotObj.status || selectedNotif.iotObj.access_status) === 'GRANTED' ? '#15803d' : '#dc2626'
                }}>
                  {(selectedNotif.iotObj.status || selectedNotif.iotObj.access_status) === 'GRANTED'
                    ? '✓ AKSES DIIZINKAN (GATE TERBUKA)'
                    : '✕ AKSES DITOLAK (ALARM / GATE TERKUNCI)'}
                </div>
              </div>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.25rem 0.6rem',
                borderRadius: '999px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155'
              }}>
                {selectedNotif.time}
              </div>
            </div>

            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '0.95rem 1rem',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem'
            }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>PENGGUNA / PELANGGAN</div>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedNotif.iotObj.customer_name || 'Terminal Hikvision'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>TERMINAL / LAPANGAN</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedNotif.iotObj.court_name || selectedNotif.iotObj.device_id || 'Smart Gate Hikvision'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>METODE VERIFIKASI</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1d4ed8', marginTop: '0.15rem' }}>
                  {selectedNotif.iotObj.access_method || 'PIN / QR Code'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>PIN / QR YANG DIGUNAKAN</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', fontFamily: 'monospace', marginTop: '0.15rem', wordBreak: 'break-all' }}>
                  {selectedNotif.iotObj.credential_used || '-'}
                </div>
              </div>
            </div>

            {selectedNotif.iotObj.reason && (
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '10px',
                padding: '0.7rem 0.9rem',
                fontSize: '0.8rem',
                color: '#92400e',
                fontWeight: 600
              }}>
                Keterangan Sistem: {selectedNotif.iotObj.reason}
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.5 }}>
            {selectedNotif.desc}
          </div>
        )}

        {/* Tombol Aksi Popup */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.6rem',
          marginTop: '1.25rem',
          paddingTop: '0.9rem',
          borderTop: '1px solid #e2e8f0'
        }}>
          {selectedNotif.targetTab && (
            <button
              type="button"
              onClick={() => {
                const tab = selectedNotif.targetTab;
                setSelectedNotif(null);
                setActiveTab(tab);
              }}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#0f172a',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {selectedNotif.bookingObj ? 'Buka Halaman Jadwal Booking' : 'Buka Tabel Log Akses Pintu'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectedNotif(null)}
            style={{
              padding: '0.55rem 1.2rem',
              borderRadius: '10px',
              border: 'none',
              background: '#12233d',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Tutup Pemberitahuan
          </button>
        </div>
      </div>
    </div>
  </div>
)}
    </>
  );
}
