import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, Save, Wifi, Copy, Check } from 'lucide-react';
import { api } from '../../services/api';

const DUITKU_CHANNELS = [
  { code: 'SP', label: 'SP — QRIS (ShopeePay / All E-Wallet)' },
  { code: 'NQ', label: 'NQ — QRIS (Nobu Bank)' },
  { code: 'GQ', label: 'GQ — QRIS (Gudang Voucher)' },
  { code: 'BC', label: 'BC — BCA Virtual Account' },
  { code: 'M2', label: 'M2 — Mandiri Virtual Account' },
  { code: 'I1', label: 'I1 — BNI Virtual Account' },
  { code: 'BR', label: 'BR — BRI Virtual Account' },
  { code: 'OV', label: 'OV — OVO' },
  { code: 'DA', label: 'DA — DANA' }
];

export default function SettingsTab({
  user,
  staffUsers,
  iotLogs,
  setUserModalOpen,
  setEditingUser,
  setUserForm,
  handleDeleteUser
}) {
  const defaultOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://pjbook.maudynetwork.id';
  const [duitkuForm, setDuitkuForm] = useState({
    enabled: true,
    env: 'sandbox',
    merchant_code: '',
    api_key: '',
    payment_method: 'SP',
    callback_url: `${defaultOrigin}/api/payments/duitku/callback`,
    return_url: defaultOrigin
  });
  const [duitkuMeta, setDuitkuMeta] = useState({
    configured: false,
    has_api_key: false,
    api_key_masked: '',
    source: 'none'
  });
  const [savingDuitku, setSavingDuitku] = useState(false);
  const [testingDuitku, setTestingDuitku] = useState(false);
  const [duitkuMsg, setDuitkuMsg] = useState(null); // { type: 'success'|'error', text: string }
  const [copiedCallback, setCopiedCallback] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getDuitkuSettings();
        if (active && res?.success && res.data) {
          const d = res.data;
          setDuitkuForm({
            enabled: d.enabled !== undefined ? Boolean(d.enabled) : true,
            env: d.env || 'sandbox',
            merchant_code: d.merchant_code || '',
            api_key: '',
            payment_method: d.payment_method || 'SP',
            callback_url: d.callback_url && !d.callback_url.includes('localhost')
              ? d.callback_url
              : `${defaultOrigin}/api/payments/duitku/callback`,
            return_url: d.return_url && !d.return_url.includes('localhost')
              ? d.return_url
              : defaultOrigin
          });
          setDuitkuMeta({
            configured: Boolean(d.configured),
            has_api_key: Boolean(d.has_api_key),
            api_key_masked: d.api_key_masked || '',
            source: d.source || 'none'
          });
        }
      } catch (_) {}
    })();
    return () => { active = false; };
  }, []);

  const handleSaveDuitku = async (e) => {
    e.preventDefault();
    setSavingDuitku(true);
    setDuitkuMsg(null);
    try {
      const res = await api.updateDuitkuSettings(duitkuForm);
      if (res?.success && res.data) {
        const d = res.data;
        setDuitkuForm(prev => ({
          ...prev,
          enabled: Boolean(d.enabled),
          env: d.env || 'sandbox',
          merchant_code: d.merchant_code || '',
          api_key: '',
          payment_method: d.payment_method || 'SP',
          callback_url: d.callback_url || prev.callback_url,
          return_url: d.return_url || prev.return_url
        }));
        setDuitkuMeta({
          configured: Boolean(d.configured),
          has_api_key: Boolean(d.has_api_key),
          api_key_masked: d.api_key_masked || '',
          source: d.source || 'database'
        });
        setDuitkuMsg({ type: 'success', text: res.message || 'Pengaturan Duitku berhasil disimpan.' });
      } else {
        setDuitkuMsg({ type: 'error', text: res?.message || 'Gagal menyimpan pengaturan Duitku.' });
      }
    } catch (err) {
      setDuitkuMsg({ type: 'error', text: 'Gagal terhubung ke server saat menyimpan pengaturan Duitku.' });
    } finally {
      setSavingDuitku(false);
    }
  };

  const handleTestDuitku = async () => {
    setTestingDuitku(true);
    setDuitkuMsg(null);
    try {
      const res = await api.testDuitkuConnection();
      setDuitkuMsg({
        type: res?.success ? 'success' : 'error',
        text: res?.message || (res?.success ? 'Koneksi Duitku berhasil.' : 'Koneksi Duitku gagal.')
      });
    } catch (err) {
      setDuitkuMsg({ type: 'error', text: 'Gagal menghubungi server untuk tes koneksi Duitku.' });
    } finally {
      setTestingDuitku(false);
    }
  };

  const handleCopyCallback = () => {
    if (!duitkuForm.callback_url) return;
    navigator.clipboard?.writeText(duitkuForm.callback_url);
    setCopiedCallback(true);
    setTimeout(() => setCopiedCallback(false), 1800);
  };

  return (
<div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
  {/* PENGATURAN PAYMENT GATEWAY DUITKU.COM */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
    border: '1px solid #e2e8f0'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        <div style={{
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          background: '#eff6ff',
          color: '#1d4ed8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <CreditCard size={20} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Pengaturan Payment Gateway Duitku.com
          </h2>
          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.15rem' }}>
            Konfigurasi API V2 Inquiry &amp; Callback otomatis (QRIS / Virtual Account / E-Wallet).
          </div>
        </div>
      </div>
      <span style={{
        fontSize: '0.72rem',
        fontWeight: 800,
        padding: '4px 10px',
        borderRadius: '999px',
        background: duitkuMeta.configured ? '#ecfdf5' : '#fffbeb',
        color: duitkuMeta.configured ? '#047857' : '#b45309',
        border: `1px solid ${duitkuMeta.configured ? '#a7f3d0' : '#fde68a'}`
      }}>
        {duitkuMeta.configured
          ? `● AKTIF (${String(duitkuForm.env || 'sandbox').toUpperCase()})`
          : '● BELUM DIKONFIGURASI (MODE QRIS DUMMY)'}
      </span>
    </div>

    {duitkuMsg && (
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        marginBottom: '1rem',
        fontSize: '0.82rem',
        fontWeight: 600,
        background: duitkuMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
        color: duitkuMsg.type === 'success' ? '#166534' : '#b91c1c',
        border: `1px solid ${duitkuMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`
      }}>
        {duitkuMsg.text}
      </div>
    )}

    <form onSubmit={handleSaveDuitku} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <label style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.55rem',
        fontSize: '0.84rem',
        fontWeight: 600,
        color: '#0f172a',
        cursor: 'pointer',
        width: 'fit-content'
      }}>
        <input
          type="checkbox"
          checked={duitkuForm.enabled}
          onChange={(e) => setDuitkuForm(prev => ({ ...prev, enabled: e.target.checked }))}
          style={{ width: '16px', height: '16px', accentColor: '#0f766e' }}
        />
        Aktifkan Pembayaran Otomatis Duitku.com
      </label>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>MODE ENVIRONMENT *</label>
          <select
            value={duitkuForm.env}
            onChange={(e) => setDuitkuForm(prev => ({ ...prev, env: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          >
            <option value="sandbox">Sandbox (Testing — sandbox.duitku.com)</option>
            <option value="production">Production (Live — passport.duitku.com)</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>MERCHANT CODE *</label>
          <input
            type="text"
            placeholder="Contoh: DS12345"
            value={duitkuForm.merchant_code}
            onChange={(e) => setDuitkuForm(prev => ({ ...prev, merchant_code: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>API KEY DUITKU *</label>
          <input
            type="password"
            placeholder={duitkuMeta.has_api_key ? `Tersimpan (${duitkuMeta.api_key_masked}) — kosongkan jika tetap` : 'Masukkan API Key dari Dashboard Duitku'}
            value={duitkuForm.api_key}
            onChange={(e) => setDuitkuForm(prev => ({ ...prev, api_key: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>CHANNEL PEMBAYARAN DEFAULT</label>
          <select
            value={duitkuForm.payment_method}
            onChange={(e) => setDuitkuForm(prev => ({ ...prev, payment_method: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          >
            {DUITKU_CHANNELS.map(ch => (
              <option key={ch.code} value={ch.code}>{ch.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>CALLBACK URL (TEMPEL DI DASHBOARD DUITKU)</label>
          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
            <input
              type="url"
              value={duitkuForm.callback_url}
              onChange={(e) => setDuitkuForm(prev => ({ ...prev, callback_url: e.target.value }))}
              style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'monospace' }}
            />
            <button
              type="button"
              onClick={handleCopyCallback}
              title="Salin Callback URL"
              style={{
                padding: '0 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.76rem',
                fontWeight: 600
              }}
            >
              {copiedCallback ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
              {copiedCallback ? 'Disalin' : 'Salin'}
            </button>
          </div>
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>RETURN URL (HALAMAN SETELAH BAYAR)</label>
          <input
            type="url"
            value={duitkuForm.return_url}
            onChange={(e) => setDuitkuForm(prev => ({ ...prev, return_url: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.25rem' }}>
        <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
          Sumber aktif: <strong>{duitkuMeta.source === 'database' ? 'Database (Disimpan via Dashboard)' : duitkuMeta.source === 'env' ? 'Environment Variable (.env / Coolify)' : 'Belum diatur'}</strong>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleTestDuitku}
            disabled={testingDuitku || savingDuitku}
            style={{
              padding: '0.55rem 0.95rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: testingDuitku ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Wifi size={14} /> {testingDuitku ? 'Menguji...' : 'Tes Koneksi Duitku'}
          </button>
          <button
            type="submit"
            disabled={savingDuitku}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              background: '#0f766e',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: savingDuitku ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Save size={14} /> {savingDuitku ? 'Menyimpan...' : 'Simpan Pengaturan Duitku'}
          </button>
        </div>
      </div>
    </form>
  </div>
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
