import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, Save, Wifi, Copy, Check, Mail, Send } from 'lucide-react';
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
  const [pgTab, setPgTab] = useState('DUITKU'); // 'DUITKU' | 'XENDIT'
  const [providerPref, setProviderPref] = useState('AUTO');
  const [activeProvider, setActiveProvider] = useState('SIMULATION');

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

  const [xenditForm, setXenditForm] = useState({
    enabled: true,
    secret_key: '',
    callback_token: '',
    success_redirect_url: defaultOrigin,
    failure_redirect_url: defaultOrigin
  });
  const [xenditMeta, setXenditMeta] = useState({
    configured: false,
    env: 'sandbox',
    has_secret_key: false,
    secret_key_masked: '',
    has_callback_token: false,
    callback_token_masked: '',
    callback_url: `${defaultOrigin}/api/payments/xendit/callback`,
    source: 'none'
  });
  const [savingXendit, setSavingXendit] = useState(false);
  const [testingXendit, setTestingXendit] = useState(false);
  const [xenditMsg, setXenditMsg] = useState(null);
  const [copiedXenditCb, setCopiedXenditCb] = useState(false);

  const [manualForm, setManualForm] = useState({
    bank_name: '',
    account_number: '',
    account_holder: '',
    whatsapp_confirm: '',
    email_confirm: '',
    instructions: '',
    qris_image_url: ''
  });
  const [savingManual, setSavingManual] = useState(false);
  const [uploadingManualQris, setUploadingManualQris] = useState(false);
  const [manualMsg, setManualMsg] = useState(null);

  const [emailForm, setEmailForm] = useState({
    enabled: true,
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_pass: '',
    smtp_from: ''
  });
  const [emailMeta, setEmailMeta] = useState({
    configured: false,
    has_pass: false,
    pass_masked: '',
    source: 'none'
  });
  const [testEmailTarget, setTestEmailTarget] = useState(user?.email || '');
  const [savingEmail, setSavingEmail] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState(null);

  const [googleClientIdInput, setGoogleClientIdInput] = useState('');
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [savingGoogleOAuth, setSavingGoogleOAuth] = useState(false);
  const [googleOAuthMsg, setGoogleOAuthMsg] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dRes, xRes, mRes, eRes, gRes] = await Promise.all([
          api.getDuitkuSettings().catch(() => null),
          api.getXenditSettings().catch(() => null),
          api.getManualPaymentSettings().catch(() => null),
          api.getEmailSettings().catch(() => null),
          api.getGoogleSettings().catch(() => null)
        ]);
        if (active && gRes?.success && gRes.data) {
          setGoogleClientIdInput(gRes.data.client_id || '');
          setGoogleOAuthConfigured(Boolean(gRes.data.configured));
        }
        if (active && eRes?.success && eRes.data) {
          const e = eRes.data;
          setEmailForm({
            enabled: e.enabled !== undefined ? Boolean(e.enabled) : true,
            smtp_host: e.smtp_host || 'smtp.gmail.com',
            smtp_port: Number(e.smtp_port || 587),
            smtp_secure: Boolean(e.smtp_secure),
            smtp_user: e.smtp_user || '',
            smtp_pass: '',
            smtp_from: e.smtp_from || ''
          });
          setEmailMeta({
            configured: Boolean(e.configured),
            has_pass: Boolean(e.has_pass),
            pass_masked: e.pass_masked || '',
            source: e.source || 'none'
          });
        }
        if (active && dRes?.success && dRes.data) {
          const d = dRes.data;
          if (d.provider_preference) setProviderPref(d.provider_preference);
          if (d.active_provider) setActiveProvider(d.active_provider);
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
        if (active && xRes?.success && xRes.data) {
          const x = xRes.data;
          if (x.provider_preference) setProviderPref(x.provider_preference);
          if (x.active_provider) setActiveProvider(x.active_provider);
          setXenditForm({
            enabled: x.enabled !== undefined ? Boolean(x.enabled) : true,
            secret_key: '',
            callback_token: '',
            success_redirect_url: x.success_redirect_url && !x.success_redirect_url.includes('localhost')
              ? x.success_redirect_url
              : defaultOrigin,
            failure_redirect_url: x.failure_redirect_url && !x.failure_redirect_url.includes('localhost')
              ? x.failure_redirect_url
              : defaultOrigin
          });
          setXenditMeta({
            configured: Boolean(x.configured),
            env: x.env || 'sandbox',
            has_secret_key: Boolean(x.has_secret_key),
            secret_key_masked: x.secret_key_masked || '',
            has_callback_token: Boolean(x.has_callback_token),
            callback_token_masked: x.callback_token_masked || '',
            callback_url: x.callback_url && !x.callback_url.includes('localhost')
              ? x.callback_url
              : `${defaultOrigin}/api/payments/xendit/callback`,
            source: x.source || 'none'
          });
        }
        if (active && mRes?.success && mRes.data) {
          const m = mRes.data;
          setManualForm({
            bank_name: m.bank_name || '',
            account_number: m.account_number || '',
            account_holder: m.account_holder || '',
            whatsapp_confirm: m.whatsapp_confirm || '',
            email_confirm: m.email_confirm || '',
            instructions: m.instructions || '',
            qris_image_url: m.qris_image_url || ''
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
      const res = await api.updateDuitkuSettings({ ...duitkuForm, provider_preference: providerPref });
      if (res?.success && res.data) {
        const d = res.data;
        if (d.provider_preference) setProviderPref(d.provider_preference);
        if (d.active_provider) setActiveProvider(d.active_provider);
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

  const handleSaveXendit = async (e) => {
    e.preventDefault();
    setSavingXendit(true);
    setXenditMsg(null);
    try {
      const res = await api.updateXenditSettings({ ...xenditForm, provider_preference: providerPref });
      if (res?.success && res.data) {
        const x = res.data;
        if (x.provider_preference) setProviderPref(x.provider_preference);
        if (x.active_provider) setActiveProvider(x.active_provider);
        setXenditForm(prev => ({
          ...prev,
          enabled: Boolean(x.enabled),
          secret_key: '',
          callback_token: '',
          success_redirect_url: x.success_redirect_url || prev.success_redirect_url,
          failure_redirect_url: x.failure_redirect_url || prev.failure_redirect_url
        }));
        setXenditMeta(prev => ({
          ...prev,
          configured: Boolean(x.configured),
          env: x.env || 'sandbox',
          has_secret_key: Boolean(x.has_secret_key),
          secret_key_masked: x.secret_key_masked || '',
          has_callback_token: Boolean(x.has_callback_token),
          callback_token_masked: x.callback_token_masked || '',
          source: x.source || 'database'
        }));
        setXenditMsg({ type: 'success', text: res.message || 'Pengaturan Xendit berhasil disimpan.' });
      } else {
        setXenditMsg({ type: 'error', text: res?.message || 'Gagal menyimpan pengaturan Xendit.' });
      }
    } catch (err) {
      setXenditMsg({ type: 'error', text: 'Gagal terhubung ke server saat menyimpan pengaturan Xendit.' });
    } finally {
      setSavingXendit(false);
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

  const handleTestXendit = async () => {
    setTestingXendit(true);
    setXenditMsg(null);
    try {
      const res = await api.testXenditConnection();
      setXenditMsg({
        type: res?.success ? 'success' : 'error',
        text: res?.message || (res?.success ? 'Koneksi Xendit berhasil.' : 'Koneksi Xendit gagal.')
      });
    } catch (err) {
      setXenditMsg({ type: 'error', text: 'Gagal menghubungi server untuk tes koneksi Xendit.' });
    } finally {
      setTestingXendit(false);
    }
  };

  const handleCopyCallback = () => {
    if (!duitkuForm.callback_url) return;
    navigator.clipboard?.writeText(duitkuForm.callback_url);
    setCopiedCallback(true);
    setTimeout(() => setCopiedCallback(false), 1800);
  };

  const handleCopyXenditCallback = () => {
    if (!xenditMeta.callback_url) return;
    navigator.clipboard?.writeText(xenditMeta.callback_url);
    setCopiedXenditCb(true);
    setTimeout(() => setCopiedXenditCb(false), 1800);
  };

  const handleSaveManual = async (e) => {
    e.preventDefault();
    setSavingManual(true);
    setManualMsg(null);
    try {
      const res = await api.updateManualPaymentSettings({
        ...manualForm,
        provider_preference: providerPref
      });
      if (res?.success && res.data) {
        if (res.data.provider_preference) setProviderPref(res.data.provider_preference);
        if (res.data.active_provider) setActiveProvider(res.data.active_provider);
        setManualMsg({ type: 'success', text: res.message || 'Informasi Pembayaran Manual berhasil disimpan.' });
      } else {
        setManualMsg({ type: 'error', text: res?.message || 'Gagal menyimpan informasi Pembayaran Manual.' });
      }
    } catch (err) {
      setManualMsg({ type: 'error', text: 'Gagal terhubung ke server saat menyimpan pembayaran manual.' });
    } finally {
      setSavingManual(false);
    }
  };

  const handleUploadManualQris = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingManualQris(true);
    setManualMsg(null);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api.uploadManualQrisImage(dataUrl);
      if (res?.success && res.url) {
        setManualForm(prev => ({ ...prev, qris_image_url: res.url }));
        setManualMsg({ type: 'success', text: 'Gambar QRIS berhasil diupload. Klik "Simpan Pembayaran Manual" untuk menerapkan.' });
      } else {
        setManualMsg({ type: 'error', text: res?.message || 'Gagal mengupload gambar QRIS.' });
      }
    } catch (err) {
      setManualMsg({ type: 'error', text: 'Gagal memproses file gambar QRIS.' });
    } finally {
      setUploadingManualQris(false);
      e.target.value = '';
    }
  };

  const handleSaveEmailSettings = async (e) => {
    e.preventDefault();
    setSavingEmail(true);
    setEmailMsg(null);
    try {
      const res = await api.updateEmailSettings({
        ...emailForm,
        smtp_port: Number(emailForm.smtp_port || 587)
      });
      if (res?.success && res.data) {
        setEmailMeta({
          configured: Boolean(res.data.configured),
          has_pass: Boolean(res.data.has_pass),
          pass_masked: res.data.pass_masked || '',
          source: res.data.source || 'database'
        });
        setEmailForm(prev => ({ ...prev, smtp_pass: '' }));
        setEmailMsg({ type: 'success', text: res.message || 'Konfigurasi Email SMTP berhasil disimpan.' });
      } else {
        setEmailMsg({ type: 'error', text: res?.message || 'Gagal menyimpan konfigurasi Email SMTP.' });
      }
    } catch (err) {
      setEmailMsg({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailTarget || !testEmailTarget.includes('@')) {
      setEmailMsg({ type: 'error', text: 'Masukkan alamat email tujuan uji coba yang valid.' });
      return;
    }
    setTestingEmail(true);
    setEmailMsg(null);
    try {
      const res = await api.sendTestReminderEmail(testEmailTarget);
      if (res?.success) {
        setEmailMsg({ type: 'success', text: res.message || `Email uji coba terkirim ke ${testEmailTarget}.` });
      } else {
        setEmailMsg({ type: 'error', text: res?.message || 'Gagal mengirim email uji coba.' });
      }
    } catch (err) {
      setEmailMsg({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleSaveGoogleOAuth = async (e) => {
    e.preventDefault();
    setSavingGoogleOAuth(true);
    setGoogleOAuthMsg(null);
    try {
      const res = await api.updateGoogleSettings({
        client_id: googleClientIdInput.trim(),
        enabled: Boolean(googleClientIdInput.trim())
      });
      if (res?.success && res.data) {
        setGoogleOAuthConfigured(Boolean(res.data.configured));
        setGoogleOAuthMsg({ type: 'success', text: res.message || 'Google OAuth Client ID berhasil disimpan.' });
      } else {
        setGoogleOAuthMsg({ type: 'error', text: res?.message || 'Gagal menyimpan Google OAuth Client ID.' });
      }
    } catch (err) {
      setGoogleOAuthMsg({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setSavingGoogleOAuth(false);
    }
  };

  return (
<div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
  {/* PENGATURAN PAYMENT GATEWAY (DUITKU.COM & XENDIT) */}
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
            Pengaturan Payment Gateway (Duitku.com &amp; Xendit)
          </h2>
          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.15rem' }}>
            Pilih provider aktif dan konfigurasikan API Key serta Webhook Callback otomatis.
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <select
          value={providerPref}
          onChange={(e) => setProviderPref(e.target.value)}
          title="Pilih Payment Gateway yang digunakan saat checkout"
          style={{
            padding: '0.38rem 0.65rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            fontSize: '0.76rem',
            fontWeight: 700,
            color: '#0f172a',
            cursor: 'pointer'
          }}
        >
          <option value="AUTO">Provider: Otomatis (Prioritas Terkonfigurasi)</option>
          <option value="DUITKU">Provider: Duitku.com</option>
          <option value="XENDIT">Provider: Xendit</option>
          <option value="SIMULATION">Provider: Pembayaran Manual (Konfirmasi Admin)</option>
        </select>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 800,
          padding: '4px 10px',
          borderRadius: '999px',
          background: activeProvider !== 'SIMULATION' ? '#ecfdf5' : '#fffbeb',
          color: activeProvider !== 'SIMULATION' ? '#047857' : '#b45309',
          border: `1px solid ${activeProvider !== 'SIMULATION' ? '#a7f3d0' : '#fde68a'}`
        }}>
          {activeProvider === 'XENDIT'
            ? `● AKTIF: XENDIT (${String(xenditMeta.env || 'sandbox').toUpperCase()})`
            : activeProvider === 'DUITKU'
            ? `● AKTIF: DUITKU (${String(duitkuForm.env || 'sandbox').toUpperCase()})`
            : '● MODE KONFIRMASI MANUAL'}
        </span>
      </div>
    </div>

    {/* Tab Switcher: Duitku.com | Xendit */}
    <div style={{
      display: 'inline-flex',
      background: '#f1f5f9',
      padding: '4px',
      borderRadius: '10px',
      border: '1px solid #e2e8f0',
      marginBottom: '1rem',
      gap: '4px'
    }}>
      <button
        type="button"
        onClick={() => setPgTab('DUITKU')}
        style={{
          padding: '0.45rem 1rem',
          borderRadius: '7px',
          border: 'none',
          background: pgTab === 'DUITKU' ? '#12233d' : 'transparent',
          color: pgTab === 'DUITKU' ? '#ffffff' : '#475569',
          fontSize: '0.78rem',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        Duitku.com {duitkuMeta.configured ? '✓' : ''}
      </button>
      <button
        type="button"
        onClick={() => setPgTab('XENDIT')}
        style={{
          padding: '0.45rem 1rem',
          borderRadius: '7px',
          border: 'none',
          background: pgTab === 'XENDIT' ? '#12233d' : 'transparent',
          color: pgTab === 'XENDIT' ? '#ffffff' : '#475569',
          fontSize: '0.78rem',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        Xendit (Invoice API) {xenditMeta.configured ? '✓' : ''}
      </button>
      <button
        type="button"
        onClick={() => setPgTab('MANUAL')}
        style={{
          padding: '0.45rem 1rem',
          borderRadius: '7px',
          border: 'none',
          background: pgTab === 'MANUAL' ? '#12233d' : 'transparent',
          color: pgTab === 'MANUAL' ? '#ffffff' : '#475569',
          fontSize: '0.78rem',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        Pembayaran Manual {(manualForm.bank_name || manualForm.qris_image_url) ? '✓' : ''}
      </button>
    </div>

    {pgTab === 'DUITKU' && (
    <>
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
    </>
    )}

    {pgTab === 'XENDIT' && (
    <>
    {xenditMsg && (
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        marginBottom: '1rem',
        fontSize: '0.82rem',
        fontWeight: 600,
        background: xenditMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
        color: xenditMsg.type === 'success' ? '#166534' : '#b91c1c',
        border: `1px solid ${xenditMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`
      }}>
        {xenditMsg.text}
      </div>
    )}

    <form onSubmit={handleSaveXendit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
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
          checked={xenditForm.enabled}
          onChange={(e) => setXenditForm(prev => ({ ...prev, enabled: e.target.checked }))}
          style={{ width: '16px', height: '16px', accentColor: '#0f766e' }}
        />
        Aktifkan Pembayaran Otomatis Xendit (Invoice API v2 — QRIS, Virtual Account, E-Wallet)
      </label>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>SECRET API KEY XENDIT *</label>
          <input
            type="password"
            placeholder={xenditMeta.has_secret_key ? `Tersimpan (${xenditMeta.secret_key_masked}) — kosongkan jika tetap` : 'xnd_development_... atau xnd_production_...'}
            value={xenditForm.secret_key}
            onChange={(e) => setXenditForm(prev => ({ ...prev, secret_key: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
          <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.2rem' }}>
            Mode Test/Live otomatis terdeteksi dari prefix key (<code>xnd_development_</code> vs <code>xnd_production_</code>).
          </div>
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>CALLBACK VERIFICATION TOKEN *</label>
          <input
            type="password"
            placeholder={xenditMeta.has_callback_token ? `Tersimpan (${xenditMeta.callback_token_masked}) — kosongkan jika tetap` : 'Salin dari Dashboard Xendit → Settings → Webhooks'}
            value={xenditForm.callback_token}
            onChange={(e) => setXenditForm(prev => ({ ...prev, callback_token: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
          <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.2rem' }}>
            Digunakan untuk memverifikasi header <code>x-callback-token</code> dari Xendit.
          </div>
        </div>
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>WEBHOOK CALLBACK URL (TEMPEL DI DASHBOARD XENDIT → INVOICES PAID)</label>
        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
          <input
            type="text"
            readOnly
            value={xenditMeta.callback_url}
            style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.82rem', fontFamily: 'monospace', color: '#334155' }}
          />
          <button
            type="button"
            onClick={handleCopyXenditCallback}
            title="Salin Webhook URL Xendit"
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
            {copiedXenditCb ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
            {copiedXenditCb ? 'Disalin' : 'Salin'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>SUCCESS REDIRECT URL</label>
          <input
            type="url"
            value={xenditForm.success_redirect_url}
            onChange={(e) => setXenditForm(prev => ({ ...prev, success_redirect_url: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>FAILURE REDIRECT URL</label>
          <input
            type="url"
            value={xenditForm.failure_redirect_url}
            onChange={(e) => setXenditForm(prev => ({ ...prev, failure_redirect_url: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.25rem' }}>
        <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
          Sumber aktif: <strong>{xenditMeta.source === 'database' ? 'Database (Disimpan via Dashboard)' : xenditMeta.source === 'env' ? 'Environment Variable (.env / Coolify)' : 'Belum diatur'}</strong>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleTestXendit}
            disabled={testingXendit || savingXendit}
            style={{
              padding: '0.55rem 0.95rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: testingXendit ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Wifi size={14} /> {testingXendit ? 'Menguji...' : 'Tes Koneksi Xendit'}
          </button>
          <button
            type="submit"
            disabled={savingXendit}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              background: '#0f766e',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: savingXendit ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Save size={14} /> {savingXendit ? 'Menyimpan...' : 'Simpan Pengaturan Xendit'}
          </button>
        </div>
      </div>
    </form>
    </>
    )}

    {pgTab === 'MANUAL' && (
    <>
    {manualMsg && (
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        marginBottom: '1rem',
        fontSize: '0.82rem',
        fontWeight: 600,
        background: manualMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
        color: manualMsg.type === 'success' ? '#166534' : '#b91c1c',
        border: `1px solid ${manualMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`
      }}>
        {manualMsg.text}
      </div>
    )}

    <form onSubmit={handleSaveManual} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div style={{ fontSize: '0.78rem', color: '#475569', background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '9px', border: '1px solid #e2e8f0' }}>
        Informasi di bawah ini akan ditampilkan kepada pelanggan di layar pembayaran ketika mode <strong>Pembayaran Manual (Konfirmasi Admin)</strong> aktif. Persetujuan pembayaran dilakukan melalui menu <strong>Jadwal Saya → Approve Pembayaran</strong>.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NAMA BANK</label>
          <input
            type="text"
            placeholder="Contoh: BCA / Mandiri / BRI"
            value={manualForm.bank_name}
            onChange={(e) => setManualForm(prev => ({ ...prev, bank_name: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NOMOR REKENING</label>
          <input
            type="text"
            placeholder="Contoh: 1234567890"
            value={manualForm.account_number}
            onChange={(e) => setManualForm(prev => ({ ...prev, account_number: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>ATAS NAMA REKENING</label>
          <input
            type="text"
            placeholder="Contoh: PT Patra Booking"
            value={manualForm.account_holder}
            onChange={(e) => setManualForm(prev => ({ ...prev, account_holder: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NO. WHATSAPP KONFIRMASI ADMIN</label>
          <input
            type="tel"
            placeholder="Contoh: 081234567890"
            value={manualForm.whatsapp_confirm}
            onChange={(e) => setManualForm(prev => ({ ...prev, whatsapp_confirm: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>EMAIL KONFIRMASI ADMIN</label>
          <input
            type="email"
            placeholder="Contoh: admin@domain-anda.com"
            value={manualForm.email_confirm}
            onChange={(e) => setManualForm(prev => ({ ...prev, email_confirm: e.target.value }))}
            style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>INSTRUKSI / CATATAN PEMBAYARAN MANUAL</label>
        <textarea
          rows={2}
          placeholder="Contoh: Silakan transfer sesuai nominal lalu kirim bukti transfer ke WhatsApp Admin agar E-Tiket segera diaktifkan."
          value={manualForm.instructions}
          onChange={(e) => setManualForm(prev => ({ ...prev, instructions: e.target.value }))}
          style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontFamily: 'inherit', boxSizing: 'border-box' }}
        />
      </div>

      {/* Upload Gambar QRIS Toko (Opsional) */}
      <div style={{
        border: '1px dashed #94a3b8',
        borderRadius: '10px',
        padding: '0.85rem',
        background: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {manualForm.qris_image_url ? (
            <img
              src={manualForm.qris_image_url}
              alt="QRIS Manual"
              style={{ width: '68px', height: '68px', objectFit: 'contain', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff' }}
            />
          ) : (
            <div style={{ width: '68px', height: '68px', borderRadius: '8px', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', color: '#64748b', textAlign: 'center', padding: '4px' }}>
              Belum ada QRIS
            </div>
          )}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
              GAMBAR QRIS TOKO (OPSIONAL)
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
              Jika diupload, gambar QRIS ini tampil di halaman pembayaran pelanggan pada mode manual.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label style={{
            padding: '0.48rem 0.85rem',
            borderRadius: '8px',
            background: uploadingManualQris ? '#64748b' : '#0284c7',
            color: '#ffffff',
            fontSize: '0.76rem',
            fontWeight: 700,
            cursor: uploadingManualQris ? 'wait' : 'pointer'
          }}>
            {uploadingManualQris ? 'Mengupload...' : 'Upload QRIS'}
            <input
              type="file"
              accept="image/*"
              disabled={uploadingManualQris}
              onChange={handleUploadManualQris}
              style={{ display: 'none' }}
            />
          </label>
          {manualForm.qris_image_url && (
            <button
              type="button"
              onClick={() => setManualForm(prev => ({ ...prev, qris_image_url: '' }))}
              style={{
                padding: '0.48rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#dc2626',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Hapus
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.25rem' }}>
        <button
          type="submit"
          disabled={savingManual}
          style={{
            padding: '0.55rem 1.1rem',
            borderRadius: '8px',
            border: 'none',
            background: '#0f766e',
            color: '#ffffff',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: savingManual ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <Save size={14} /> {savingManual ? 'Menyimpan...' : 'Simpan Pembayaran Manual'}
        </button>
      </div>
    </form>
    </>
    )}
  </div>

  {/* PENGATURAN NOTIFIKASI EMAIL PENGINGAT 15 MENIT RUANG MEETING */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
      <div>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Mail size={18} color="#0284c7" />
          Notifikasi Email Otomatis (Pengingat 15 Menit Ruang Meeting)
        </h2>
        <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.3rem 0 0' }}>
          Sistem otomatis mengecek setiap menit dan mengirim email ke alamat email pelanggan yang terdaftar saat booking ketika penggunaan ruang meeting akan berakhir dalam 15 menit lagi.
        </p>
      </div>
      <span style={{
        padding: '0.3rem 0.75rem',
        borderRadius: '999px',
        fontSize: '0.74rem',
        fontWeight: 700,
        background: emailMeta.configured ? '#ecfdf5' : '#fffbeb',
        color: emailMeta.configured ? '#047857' : '#b45309',
        border: `1px solid ${emailMeta.configured ? '#a7f3d0' : '#fde68a'}`
      }}>
        {emailMeta.configured ? '● SMTP AKTIF (LIVE)' : '○ MODE SIMULASI LOG (SMTP Belum Diatur)'}
      </span>
    </div>

    {emailMsg && (
      <div style={{
        marginBottom: '1rem',
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        fontSize: '0.82rem',
        fontWeight: 600,
        background: emailMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
        color: emailMsg.type === 'success' ? '#047857' : '#b91c1c',
        border: `1px solid ${emailMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`
      }}>
        {emailMsg.text}
      </div>
    )}

    <form onSubmit={handleSaveEmailSettings} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>SMTP HOST</label>
          <input
            type="text"
            required
            value={emailForm.smtp_host}
            onChange={(e) => setEmailForm(prev => ({ ...prev, smtp_host: e.target.value }))}
            placeholder="smtp.gmail.com"
            style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>SMTP PORT</label>
          <input
            type="number"
            required
            value={emailForm.smtp_port}
            onChange={(e) => setEmailForm(prev => ({ ...prev, smtp_port: Number(e.target.value) }))}
            placeholder="587"
            style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>EMAIL PENGIRIM (SMTP USER)</label>
          <input
            type="email"
            required
            value={emailForm.smtp_user}
            onChange={(e) => setEmailForm(prev => ({ ...prev, smtp_user: e.target.value }))}
            placeholder="notifikasi@gmail.com"
            style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>
            APP PASSWORD SMTP {emailMeta.has_pass ? `(Tersimpan: ${emailMeta.pass_masked})` : ''}
          </label>
          <input
            type="password"
            value={emailForm.smtp_pass}
            onChange={(e) => setEmailForm(prev => ({ ...prev, smtp_pass: e.target.value }))}
            placeholder={emailMeta.has_pass ? 'Kosongkan jika tidak diubah' : '16 digit App Password Gmail'}
            style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.85rem', alignItems: 'end' }}>
        <div>
          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NAMA &amp; ALAMAT PENGIRIM (OPSIONAL)</label>
          <input
            type="text"
            value={emailForm.smtp_from}
            onChange={(e) => setEmailForm(prev => ({ ...prev, smtp_from: e.target.value }))}
            placeholder="PJBOOKING Patra Jasa <notifikasi@gmail.com>"
            style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
          />
        </div>
        <button
          type="submit"
          disabled={savingEmail}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.62rem 1.15rem',
            borderRadius: '8px',
            border: 'none',
            background: '#0f2942',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.84rem',
            cursor: 'pointer'
          }}
        >
          <Save size={14} /> {savingEmail ? 'Menyimpan...' : 'Simpan SMTP'}
        </button>
      </div>
    </form>

    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
      <input
        type="email"
        value={testEmailTarget}
        onChange={(e) => setTestEmailTarget(e.target.value)}
        placeholder="Email tujuan uji coba (contoh: pelanggan@gmail.com)"
        style={{ flex: '1 1 240px', padding: '0.58rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
      />
      <button
        type="button"
        onClick={handleSendTestEmail}
        disabled={testingEmail}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.58rem 1rem',
          borderRadius: '8px',
          border: '1px solid #0284c7',
          background: '#f0f9ff',
          color: '#0369a1',
          fontWeight: 700,
          fontSize: '0.82rem',
          cursor: 'pointer'
        }}
      >
        <Send size={14} /> {testingEmail ? 'Mengirim...' : 'Kirim Email Uji Coba (15 Menit)'}
      </button>
    </div>
  </div>

  {/* PENGATURAN GOOGLE OAUTH 2.0 (LOGIN DENGAN AKUN GOOGLE BROWSER) */}
  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
      <div>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
          Login dengan Akun Google (Google OAuth 2.0)
        </h2>
        <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.3rem 0 0' }}>
          Masukkan <strong>Google OAuth Client ID</strong> dari Google Cloud Console agar pelanggan dapat memilih akun Google asli yang terdaftar di browser saat login. Pastikan <code>{defaultOrigin}</code> ditambahkan pada <em>Authorized JavaScript origins</em>.
        </p>
      </div>
      <span style={{
        padding: '0.3rem 0.75rem',
        borderRadius: '999px',
        fontSize: '0.74rem',
        fontWeight: 700,
        background: googleOAuthConfigured ? '#ecfdf5' : '#fffbeb',
        color: googleOAuthConfigured ? '#047857' : '#b45309',
        border: `1px solid ${googleOAuthConfigured ? '#a7f3d0' : '#fde68a'}`
      }}>
        {googleOAuthConfigured ? '● AKTIF' : '○ BELUM DIATUR'}
      </span>
    </div>

    {googleOAuthMsg && (
      <div style={{
        marginBottom: '0.85rem',
        padding: '0.7rem 1rem',
        borderRadius: '10px',
        fontSize: '0.82rem',
        fontWeight: 600,
        background: googleOAuthMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
        color: googleOAuthMsg.type === 'success' ? '#047857' : '#b91c1c',
        border: `1px solid ${googleOAuthMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`
      }}>
        {googleOAuthMsg.text}
      </div>
    )}

    <form onSubmit={handleSaveGoogleOAuth} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.85rem', alignItems: 'end' }}>
      <div>
        <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>GOOGLE OAUTH CLIENT ID</label>
        <input
          type="text"
          value={googleClientIdInput}
          onChange={(e) => setGoogleClientIdInput(e.target.value)}
          placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com"
          style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
        />
      </div>
      <button
        type="submit"
        disabled={savingGoogleOAuth}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.62rem 1.15rem',
          borderRadius: '8px',
          border: 'none',
          background: '#0f2942',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '0.84rem',
          cursor: 'pointer'
        }}
      >
        <Save size={14} /> {savingGoogleOAuth ? 'Menyimpan...' : 'Simpan Client ID'}
      </button>
    </form>
  </div>

  <div style={{
    background: '#ffffff',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
  }}>
    <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
      Log Akses Pintu Otomatis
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
