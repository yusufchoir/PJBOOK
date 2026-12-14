import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  UserCheck, Calendar, CheckSquare, DoorOpen, LogOut,
  Printer, RefreshCw, ChevronLeft, ChevronRight, Cpu, ShieldCheck, Search,
  Plus, Edit3, Trash2, X
} from 'lucide-react';

const DOOR_BRAND_OPTIONS = [
  { value: 'HIKVISION', label: 'Hikvision (ISAPI)', defaultModel: 'DS-K1T342MFX', defaultPort: 80 },
  { value: 'DAHUA', label: 'Dahua (CGI HTTP Digest)', defaultModel: 'ASI1212D', defaultPort: 80 },
  { value: 'ZKTECO', label: 'ZKTeco (HTTP / REST)', defaultModel: 'SpeedFace-V5L', defaultPort: 80 },
  { value: 'ESP32_RELAY', label: 'ESP32 / WiFi Relay (HTTP)', defaultModel: 'ESP32-Relay-1CH', defaultPort: 80 },
  { value: 'GENERIC_HTTP', label: 'Brand Umum Lainnya (Generic HTTP / Webhook)', defaultModel: 'Generic Access Door', defaultPort: 80 }
];

function getBrandBadge(deviceType) {
  const t = String(deviceType || '').toUpperCase();
  if (t.includes('DAHUA')) return { label: 'DAHUA', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
  if (t.includes('ZKTECO')) return { label: 'ZKTECO', bg: '#faf5ff', color: '#7e22ce', border: '#e9d5ff' };
  if (t.includes('ESP32')) return { label: 'ESP32 / RELAY', bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' };
  if (t.includes('HIKVISION')) return { label: 'HIKVISION', bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' };
  return { label: t || 'GENERIC HTTP', bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' };
}

export default function AdminDashboard() {
  const { user, isAdmin, login, logout } = useAuth();

  // Standalone Login State for Admin Kasir Portal (/admin)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [dbStatus, setDbStatus] = useState(null);

  // Navigasi Section Aktif di 1 Halaman
  const [activeSection, setActiveSection] = useState('pos');

  // Data States (Sinkron dengan Super Admin & MySQL)
  const [courts, setCourts] = useState([]);
  const [iotDevices, setIotDevices] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dateBookings, setDateBookings] = useState([]);
  const [scheduleFilterMode, setScheduleFilterMode] = useState('ALL'); // 'ALL' | 'DATE'
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState('');
  const [doorStatusMsg, setDoorStatusMsg] = useState('');
  const [checkingDevices, setCheckingDevices] = useState(false);

  // Modal Tambah / Edit Device Access Door (Multi-Brand)
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [savingDevice, setSavingDevice] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    id: '',
    name: '',
    location: 'Pintu Masuk Utama',
    court_id: '',
    device_type: 'HIKVISION',
    model: 'DS-K1T342MFX',
    ip_address: '',
    isapi_port: 80,
    isapi_username: 'admin',
    api_key: '',
    door_no: 1,
    relay_duration_ms: 5000
  });

  // Walk-in POS Form
  const [walkInForm, setWalkInForm] = useState({
    customer_name: '',
    customer_phone: '',
    court_id: '',
    booking_date: new Date().toISOString().split('T')[0],
    start_time: `${String(Math.min(21, Math.max(8, new Date().getHours()))).padStart(2, '0')}:00`,
    duration_hours: 2
  });
  const [walkInSuccessTicket, setWalkInSuccessTicket] = useState(null);

  const loadOperationalData = async () => {
    if (!isAdmin) return;
    try {
      const [courtsRes, devicesRes, allBookingsRes, bookDateRes, statusRes] = await Promise.all([
        api.getCourts(),
        api.getIoTDevices().catch(() => null),
        api.getBookings(),
        api.getBookings({ date: scheduleDate }),
        api.getStatus().catch(() => null)
      ]);
      if (statusRes?.database) {
        setDbStatus(statusRes.database);
      }
      if (devicesRes?.success && Array.isArray(devicesRes.data)) {
        setIotDevices(devicesRes.data);
      }
      if (courtsRes?.success && Array.isArray(courtsRes.data)) {
        setCourts(courtsRes.data);
        if (courtsRes.data.length > 0 && !walkInForm.court_id) {
          setWalkInForm(prev => ({ ...prev, court_id: courtsRes.data[0].id }));
        }
      }
      if (allBookingsRes?.success && Array.isArray(allBookingsRes.data)) {
        setAllBookings(allBookingsRes.data);
      }
      if (bookDateRes?.success && Array.isArray(bookDateRes.data)) {
        setDateBookings(bookDateRes.data);
      }
    } catch (err) {
      console.error('[Admin Kasir Load Error]', err);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadOperationalData();
    // Auto-refresh interval 4 detik agar sinkron real-time saat pelanggan booking dari web/HP
    const timer = setInterval(() => {
      loadOperationalData();
    }, 4000);
    return () => clearInterval(timer);
  }, [scheduleDate, isAdmin]);

  // Cek status koneksi (Online / Offline) perangkat access door sekali saat masuk /admin
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    (async () => {
      try {
        const res = await api.checkIoTDevicesStatus();
        if (active && res?.success && Array.isArray(res.data)) {
          setIotDevices(res.data);
        }
      } catch (_) {
        // biarkan fallback data dari loadOperationalData
      }
    })();
    return () => { active = false; };
  }, [isAdmin]);

  const handleCheckDevicesStatus = async () => {
    setCheckingDevices(true);
    try {
      const res = await api.checkIoTDevicesStatus();
      if (res?.success && Array.isArray(res.data)) {
        setIotDevices(res.data);
        const onlineCount = res.data.filter(d => String(d.status || '').toUpperCase() === 'ONLINE').length;
        const offlineCount = res.data.length - onlineCount;
        setDoorStatusMsg(`✅ Status perangkat diperbarui: ${onlineCount} Online, ${offlineCount} Offline.`);
      } else {
        setDoorStatusMsg(`⚠️ Gagal mengecek status perangkat: ${res?.message || 'Unknown error'}`);
      }
    } catch (err) {
      setDoorStatusMsg('⚠️ Gagal menghubungi server untuk cek status perangkat.');
    } finally {
      setCheckingDevices(false);
    }
  };

  const handleAdminLogin = async (e) => {
    if (e) e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await login(loginEmail, loginPassword);
      if (!res.success) {
        setLoginError(res.message || 'Login Admin Kasir gagal.');
      }
    } catch (err) {
      setLoginError('Gagal terhubung ke server.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createWalkInBooking(walkInForm);
      if (res.success) {
        const detail = await api.getBookingById(res.data.booking.id);
        if (detail.success) {
          setWalkInSuccessTicket(detail.data);
          loadOperationalData();
        }
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert('Gagal memproses booking walk-in.');
    }
  };

  const handleRemoteOpenDoor = async (deviceId, label) => {
    setDoorStatusMsg(`Mengirim sinyal Buka Pintu ke ${label} (${deviceId})...`);
    try {
      const res = await api.remoteControlHikvisionDoor(deviceId, 'open');
      if (res.success) {
        setDoorStatusMsg(`✅ Pintu ${label} (${deviceId}) berhasil dibuka selama ${Math.round((res.open_duration_ms || 5000) / 1000)} detik!`);
      } else {
        setDoorStatusMsg(`⚠️ Gagal membuka pintu: ${res.message}`);
      }
    } catch (err) {
      setDoorStatusMsg('⚠️ Gagal menghubungi perangkat access door.');
    }
  };

  const openAddDeviceModal = () => {
    setEditingDevice(null);
    setDeviceForm({
      id: '',
      name: '',
      location: 'Pintu Masuk Utama',
      court_id: courts[0]?.id ? String(courts[0].id) : '',
      device_type: 'HIKVISION',
      model: 'DS-K1T342MFX',
      ip_address: '',
      isapi_port: 80,
      isapi_username: 'admin',
      api_key: '',
      door_no: 1,
      relay_duration_ms: 5000
    });
    setDeviceModalOpen(true);
  };

  const openEditDeviceModal = (dev) => {
    const matchedBrand = DOOR_BRAND_OPTIONS.find(b => String(dev.device_type || '').toUpperCase().includes(b.value))?.value || 'GENERIC_HTTP';
    setEditingDevice(dev);
    setDeviceForm({
      id: dev.id || '',
      name: dev.name || '',
      location: dev.location || 'Pintu Masuk Utama',
      court_id: dev.court_id ? String(dev.court_id) : '',
      device_type: matchedBrand,
      model: dev.model || '',
      ip_address: dev.ip_address || '',
      isapi_port: dev.isapi_port || 80,
      isapi_username: dev.isapi_username || 'admin',
      api_key: '',
      door_no: dev.door_no || 1,
      relay_duration_ms: dev.relay_duration_ms || 5000
    });
    setDeviceModalOpen(true);
  };

  const handleBrandChange = (brandValue) => {
    const preset = DOOR_BRAND_OPTIONS.find(b => b.value === brandValue);
    setDeviceForm(prev => ({
      ...prev,
      device_type: brandValue,
      model: !editingDevice && preset ? preset.defaultModel : prev.model,
      isapi_port: !editingDevice && preset ? preset.defaultPort : prev.isapi_port
    }));
  };

  const handleSaveDevice = async (e) => {
    e.preventDefault();
    if (!deviceForm.name.trim() || !deviceForm.ip_address.trim()) {
      alert('Nama perangkat dan IP Address / Host wajib diisi.');
      return;
    }
    setSavingDevice(true);
    try {
      const payload = {
        ...deviceForm,
        court_id: deviceForm.court_id ? Number(deviceForm.court_id) : null,
        isapi_port: Number(deviceForm.isapi_port) || 80,
        door_no: Number(deviceForm.door_no) || 1,
        relay_duration_ms: Number(deviceForm.relay_duration_ms) || 5000
      };
      if (editingDevice) {
        delete payload.id;
        if (!payload.api_key) delete payload.api_key;
      } else if (!payload.id.trim()) {
        delete payload.id;
      }

      const res = editingDevice
        ? await api.updateIoTDevice(editingDevice.id, payload)
        : await api.createIoTDevice(payload);

      if (res.success) {
        setDeviceModalOpen(false);
        setEditingDevice(null);
        setDoorStatusMsg(`✅ ${res.message}`);
        await loadOperationalData();
      } else {
        alert(res.message || 'Gagal menyimpan perangkat access door.');
      }
    } catch (err) {
      alert('Terjadi kesalahan saat menyimpan perangkat.');
    } finally {
      setSavingDevice(false);
    }
  };

  const handleDeleteDevice = async (dev) => {
    if (!window.confirm(`Hapus perangkat "${dev.name}" (${dev.id})?`)) return;
    try {
      const res = await api.deleteIoTDevice(dev.id);
      if (res.success) {
        setDoorStatusMsg(`🗑️ ${res.message}`);
        await loadOperationalData();
      } else {
        alert(res.message || 'Gagal menghapus perangkat.');
      }
    } catch (err) {
      alert('Gagal menghapus perangkat access door.');
    }
  };

  const changeDateBy = (days) => {
    const cur = new Date(scheduleDate);
    if (isNaN(cur.getTime())) {
      setScheduleDate(new Date().toISOString().split('T')[0]);
      return;
    }
    cur.setDate(cur.getDate() + days);
    setScheduleDate(cur.toISOString().split('T')[0]);
  };

  const displayedBookings = (scheduleFilterMode === 'ALL' ? allBookings : dateBookings).filter(b => {
    if (!scheduleSearchQuery.trim()) return true;
    const q = scheduleSearchQuery.toLowerCase();
    const cust = (b.customer_name || '').toLowerCase();
    const court = (b.court_name || '').toLowerCase();
    const code = (b.booking_code || '').toLowerCase();
    const date = (b.booking_date || '').toLowerCase();
    return cust.includes(q) || court.includes(q) || code.includes(q) || date.includes(q);
  });

  // ===========================================================================
  // STANDALONE LOGIN SCREEN KHUSUS ADMIN KASIR / OPERASIONAL (:5051 / /admin)
  // ===========================================================================
  if (!isAdmin) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 60%, #115e59 100%)',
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
              background: '#ccfbf1',
              color: '#0f766e',
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              marginBottom: '0.5rem',
              letterSpacing: '0.05em'
            }}>
              PORTAL KHUSUS ADMIN KASIR / RESEPSIONIS
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Admin Operasional & POS
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.35rem' }}>
              Halaman ini khusus untuk petugas resepsionis/kasir dan terpisah penuh dari halaman Super Admin.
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

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                EMAIL ADMIN KASIR
              </label>
              <input
                type="email"
                required
                placeholder="admin@patrabooking.com"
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
                background: '#0f766e',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                marginTop: '0.25rem'
              }}
            >
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Portal Admin Kasir'}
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
            <a href="/superadmin" style={{ color: '#1e40af', textDecoration: 'none', fontWeight: 600 }}>
              Portal Super Admin ↗
            </a>
            <a href="/" style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}>
              Web Customer ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8fafc',
      color: '#0f172a',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      {/* TOP NAVIGATION HEADER BAR (NO SIDEBAR) */}
      {dbStatus?.mode === 'memory' && (
        <div style={{
          background: '#fef3c7',
          borderBottom: '1px solid #f59e0b',
          color: '#92400e',
          padding: '0.55rem 2rem',
          fontSize: '0.82rem',
          fontWeight: 600,
          textAlign: 'center'
        }}>
          ⚠️ {dbStatus.warning || 'Database MySQL tidak tersambung. Aplikasi berjalan dalam mode in-memory fallback (data tidak permanen).'}
        </div>
      )}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)'
      }}>
        <div style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.85rem 2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          {/* Brand & Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              height: '46px',
              padding: '4px 10px',
              background: '#ffffff',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
            }}>
              <img
                src="/logo-pjbooking.png"
                alt="PJBOOKING"
                style={{ height: '36px', objectFit: 'contain' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                  Meja Kasir & Operasional
                </span>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#0f766e',
                  background: '#ccfbf1',
                  padding: '2px 8px',
                  borderRadius: '20px',
                  border: '1px solid #99f6e4'
                }}>
                  KASIR STAFF
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Walk-in POS • Cetak Tiket & PIN 6-Digit • Kontrol Gerbang Hikvision
              </div>
            </div>
          </div>

          {/* Center Nav Pills */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: '#f1f5f9',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid #e2e8f0'
          }}>
            {[
              { id: 'pos', label: 'Walk-in POS & Tiket', icon: CheckSquare },
              { id: 'jadwal', label: 'Jadwal Harian Lapangan', icon: Calendar },
              { id: 'kontrol-pintu', label: 'Kontrol Pintu IoT', icon: DoorOpen }
            ].map(item => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    const el = document.getElementById(`section-${item.id}`);
                    if (el) {
                      const y = el.getBoundingClientRect().top + window.pageYOffset - 90;
                      window.scrollTo({ top: y, behavior: 'smooth' });
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.55rem 1rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: active ? '#0f766e' : 'transparent',
                    color: active ? '#ffffff' : '#475569',
                    fontWeight: active ? 700 : 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease'
                  }}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Actions & User Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={loadOperationalData}
              title="Muat ulang data terbaru"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.38rem 0.75rem',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem'
              }}>
                {user?.name ? user.name.charAt(0).toUpperCase() : 'K'}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>{user?.name || 'Kasir'}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Staff Kasir</div>
              </div>
            </div>

            <button
              onClick={logout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid #fecaca',
                background: '#fff1f2',
                color: '#dc2626',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <LogOut size={14} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN OPERATIONAL CONTENT (FULL WIDTH EDGE-TO-EDGE) */}
      <main style={{ width: '100%', boxSizing: 'border-box', padding: '1.75rem 2rem 4rem' }}>
        {/* QUICK SUMMARY STRIP */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
          marginBottom: '1.75rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#ccfbf1',
              color: '#0f766e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <CheckSquare size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                STATUS LAYANAN KASIR
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                Walk-in POS Aktif
              </div>
            </div>
          </div>

          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#e0e7ff',
              color: '#4338ca',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Calendar size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                TOTAL BOOKING TERDATA
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {allBookings.length} Sesi Terjadwal
              </div>
            </div>
          </div>

          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.1rem 1.35rem',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <DoorOpen size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>
                TERMINAL PINTU HIKVISION
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {courts.length} Lapangan Terhubung
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: WALK-IN POS & STRUK TIKET */}
        <div id="section-pos" style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.05fr) minmax(320px, 1.15fr)', gap: '1.5rem', marginBottom: '1.75rem' }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Input Pemesanan Walk-In (Kasir)
                </h2>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Input data booking langsung di lokasi & cetak struk PIN
                </div>
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '6px' }}>
                POS LOKAL
              </span>
            </div>

              <form onSubmit={handleWalkInSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NAMA PELANGGAN *</label>
                  <input
                    type="text"
                    required
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    placeholder="Contoh: Andi Pratama"
                    value={walkInForm.customer_name}
                    onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_name: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>NO. HP / TELEGRAM PELANGGAN</label>
                  <input
                    type="tel"
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    placeholder="0812xxxxxx"
                    value={walkInForm.customer_phone}
                    onChange={(e) => setWalkInForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>PILIH LAPANGAN *</label>
                  <select
                    style={{ width: '100%', marginTop: '0.3rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    value={walkInForm.court_id}
                    onChange={(e) => setWalkInForm(prev => ({ ...prev, court_id: e.target.value }))}
                  >
                    {courts.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} - Rp {Number(c.hourly_rate).toLocaleString('id-ID')}/jam
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>TANGGAL *</label>
                    <input
                      type="date"
                      required
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      value={walkInForm.booking_date}
                      onChange={(e) => setWalkInForm(prev => ({ ...prev, booking_date: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>JAM MULAI *</label>
                    <input
                      type="time"
                      required
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      value={walkInForm.start_time}
                      onChange={(e) => setWalkInForm(prev => ({ ...prev, start_time: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>DURASI *</label>
                    <select
                      style={{ width: '100%', marginTop: '0.3rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      value={walkInForm.duration_hours}
                      onChange={(e) => setWalkInForm(prev => ({ ...prev, duration_hours: Number(e.target.value) }))}
                    >
                      {Array.from({ length: 8 }, (_, idx) => idx + 1).map(h => (
                        <option key={h} value={h}>{h} Jam</option>
                      ))}
                      <option value={24}>1 Hari (24 Jam)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.8rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0f766e',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer'
                  }}
                >
                  Proses Pembayaran Tunai & Cetak PIN Pintu
                </button>
              </form>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '1.75rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Struk Tiket & PIN Pintu Hikvision DS-K1T342MFX
                  </h2>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Barcode QR Code untuk scan di 1 pintu utama Hikvision
                  </div>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#ecfdf5', color: '#059669', padding: '3px 8px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                  CETAK STRUK
                </span>
              </div>

              {walkInSuccessTicket ? (
                <div style={{
                  background: '#f8fafc',
                  border: '2px dashed #cbd5e1',
                  borderRadius: '14px',
                  padding: '1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  alignItems: 'center'
                }}>
                  {walkInSuccessTicket.ticket?.qrDataUrl && (
                    <img
                      src={walkInSuccessTicket.ticket.qrDataUrl}
                      alt="QR"
                      style={{ width: '165px', height: '165px', background: '#fff', padding: '8px', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                    />
                  )}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>AKSES PINTU UTAMA (QR CODE ONLY):</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, fontFamily: 'monospace', color: '#0f766e', marginTop: '0.2rem' }}>
                      {walkInSuccessTicket.ticket?.qr_token}
                    </div>
                  </div>
                  <div style={{ width: '100%', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div>Pelanggan: <strong>{walkInSuccessTicket.customer_name}</strong></div>
                    <div>Lapangan: <strong>{walkInSuccessTicket.court_name}</strong></div>
                    <div>Jadwal: <strong>{walkInSuccessTicket.booking_date} ({walkInSuccessTicket.start_time.slice(0,5)} - {walkInSuccessTicket.end_time.slice(0,5)})</strong></div>
                  </div>
                  <div style={{
                    width: '100%',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '8px',
                    padding: '0.65rem 0.8rem',
                    fontSize: '0.78rem',
                    color: '#166534',
                    lineHeight: 1.4
                  }}>
                    ✓ <strong>Hardware Hikvision Fisik Terhubung:</strong> QR Code otomatis aktif di 1 Pintu Utama Hikvision (10.2.11.20).
                  </div>
                  <div style={{ width: '100%' }}>
                    <button
                      onClick={() => window.print()}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                    >
                      <Printer size={15} /> Cetak Struk Tiket QR Code
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', fontSize: '0.85rem' }}>
                  Belum ada struk tiket yang dipilih. Silakan buat booking Walk-in baru atau pilih dari tab Jadwal Harian.
                </div>
              )}
            </div>
          </div>

        {/* SECTION 2: JADWAL HARIAN LAPANGAN */}
        <div id="section-jadwal" style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
            marginBottom: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Jadwal Reservasi Lapangan
                  </h2>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: '#e0f2fe',
                    color: '#0284c7',
                    padding: '2px 8px',
                    borderRadius: '6px'
                  }}>
                    {displayedBookings.length} Booking
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Sinkron otomatis dengan Super Admin & MySQL. Klik "Lihat PIN & Struk" untuk menampilkan struk tiket di atas.
                </div>
              </div>

              {/* MODE PILLS */}
              <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '10px', gap: '3px' }}>
                <button
                  type="button"
                  onClick={() => setScheduleFilterMode('ALL')}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: scheduleFilterMode === 'ALL' ? '#0f766e' : 'transparent',
                    color: scheduleFilterMode === 'ALL' ? '#ffffff' : '#64748b',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Semua Jadwal ({allBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleFilterMode('DATE')}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: scheduleFilterMode === 'DATE' ? '#0f766e' : 'transparent',
                    color: scheduleFilterMode === 'DATE' ? '#ffffff' : '#64748b',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Filter Tanggal ({dateBookings.length})
                </button>
              </div>
            </div>

            {/* FILTER TOOLBAR: DATE CONTROLS & SEARCH */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              marginBottom: '1.25rem'
            }}>
              {/* DATE PICKER & QUICK BUTTONS */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginRight: '0.2rem' }}>Tanggal:</span>
                <button
                  type="button"
                  title="Hari Sebelumnya"
                  onClick={() => changeDateBy(-1)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    cursor: 'pointer',
                    color: '#334155'
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => {
                    setScheduleDate(e.target.value);
                    setScheduleFilterMode('DATE');
                  }}
                  style={{
                    padding: '0.42rem 0.65rem',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#ffffff'
                  }}
                />
                <button
                  type="button"
                  title="Hari Berikutnya"
                  onClick={() => changeDateBy(1)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    cursor: 'pointer',
                    color: '#334155'
                  }}
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScheduleDate(new Date().toISOString().split('T')[0]);
                    setScheduleFilterMode('DATE');
                  }}
                  style={{
                    padding: '0.42rem 0.75rem',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: '#0f766e'
                  }}
                >
                  Hari Ini
                </button>
              </div>

              {/* SEARCH BAR */}
              <div style={{ position: 'relative', minWidth: '240px', flex: '1', maxWidth: '360px' }}>
                <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Cari nama, ID, atau lapangan..."
                  value={scheduleSearchQuery}
                  onChange={(e) => setScheduleSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.45rem 0.75rem 0.45rem 2.1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    background: '#ffffff'
                  }}
                />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#f8fafc' }}>
                    {['Tanggal', 'ID Booking', 'Pelanggan', 'Lapangan', 'Jam Sesi', 'Status', 'Cetak Tiket / PIN'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontSize: '0.76rem', color: '#475569', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayedBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.84rem' }}>
                        {scheduleFilterMode === 'DATE'
                          ? `Belum ada jadwal booking pada tanggal ${scheduleDate}. Silakan klik tab "Semua Jadwal" atau ganti tanggal.`
                          : 'Tidak ada booking yang sesuai dengan pencarian.'}
                      </td>
                    </tr>
                  ) : (
                    displayedBookings.map(b => (
                      <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
                          📅 {b.booking_date}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 600 }}>{b.booking_code || `#${b.id}`}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>{b.customer_name}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.82rem' }}>{b.court_name}</td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.82rem', fontWeight: 700, color: '#0f766e' }}>
                          {String(b.start_time || '').slice(0,5)} - {String(b.end_time || '').slice(0,5)}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem', fontSize: '0.8rem', fontWeight: 700, color: '#10b981' }}>
                          {b.status || 'Lunas'}
                        </td>
                        <td style={{ padding: '0.75rem 0.6rem' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              const detail = await api.getBookingById(b.id);
                              if (detail.success) {
                                setWalkInSuccessTicket(detail.data);
                                const posEl = document.getElementById('section-pos');
                                if (posEl) posEl.scrollIntoView({ behavior: 'smooth' });
                              }
                            }}
                            style={{ padding: '0.38rem 0.8rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, color: '#0f766e' }}
                          >
                            Lihat PIN & Struk ➔
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        {/* SECTION 3: KONTROL PINTU MANUAL MULTI-BRAND */}
        <div id="section-kontrol-pintu" style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Kontrol Buka Pintu Manual (Multi-Brand Access Door)
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.25rem 0 0' }}>
                  Mendukung perangkat <strong>Hikvision (ISAPI)</strong>, <strong>Dahua (CGI)</strong>, <strong>ZKTeco</strong>, <strong>ESP32 Relay</strong>, dan <strong>brand umum lainnya</strong>.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                {(() => {
                  const onlineCount = iotDevices.filter(d => String(d.status || '').toUpperCase() === 'ONLINE').length;
                  const offlineCount = iotDevices.length - onlineCount;
                  return (
                    <>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: onlineCount > 0 ? '#f0fdf4' : '#fef2f2',
                        color: onlineCount > 0 ? '#166534' : '#b91c1c',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: `1px solid ${onlineCount > 0 ? '#bbf7d0' : '#fecaca'}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}>
                        <span style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: onlineCount > 0 ? '#16a34a' : '#dc2626',
                          display: 'inline-block'
                        }} />
                        {onlineCount} ONLINE • {offlineCount} OFFLINE
                      </span>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#f8fafc', color: '#334155', padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                        {iotDevices.length} DEVICE TERDAFTAR
                      </span>
                    </>
                  );
                })()}
                <button
                  type="button"
                  onClick={handleCheckDevicesStatus}
                  disabled={checkingDevices}
                  title="Cek status koneksi Online / Offline semua perangkat"
                  style={{
                    padding: '0.52rem 0.85rem',
                    borderRadius: '9px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: checkingDevices ? 'wait' : 'pointer',
                    opacity: checkingDevices ? 0.65 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <RefreshCw size={14} /> {checkingDevices ? 'Mengecek...' : 'Cek Status'}
                </button>
                <button
                  type="button"
                  onClick={openAddDeviceModal}
                  style={{
                    padding: '0.52rem 0.95rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: '#0f172a',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <Plus size={15} /> Tambah Device Access Door
                </button>
              </div>
            </div>

            {doorStatusMsg && (
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                fontSize: '0.84rem',
                fontWeight: 600,
                marginTop: '1rem',
                marginBottom: '1rem'
              }}>
                {doorStatusMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(285px, 1fr))', gap: '1rem', marginTop: '1.15rem' }}>
              {iotDevices.length === 0 ? (
                <div style={{
                  gridColumn: '1 / -1',
                  textAlign: 'center',
                  padding: '2rem',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '12px',
                  color: '#64748b',
                  fontSize: '0.86rem'
                }}>
                  Belum ada perangkat access door terdaftar. Klik <strong>"+ Tambah Device Access Door"</strong> untuk menambahkan perangkat Hikvision, Dahua, atau brand lainnya.
                </div>
              ) : (
                iotDevices.map(dev => {
                  const badge = getBrandBadge(dev.device_type);
                  const linkedCourt = courts.find(c => Number(c.id) === Number(dev.court_id));
                  const isOnline = String(dev.status || '').toUpperCase() === 'ONLINE';
                  return (
                    <div
                      key={dev.id}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '1.15rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.85rem',
                        background: '#ffffff'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#0f766e', fontWeight: 700 }}>
                            {dev.id}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span
                              title={isOnline
                                ? `Device Online${dev.latency_ms != null ? ` (${dev.latency_ms}ms)` : ''}`
                                : `Device Offline${dev.status_reason ? ` (${dev.status_reason})` : ' — tidak terjangkau'}`}
                              style={{
                                fontSize: '0.66rem',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: isOnline ? '#ecfdf5' : '#fef2f2',
                                color: isOnline ? '#047857' : '#dc2626',
                                border: `1px solid ${isOnline ? '#a7f3d0' : '#fecaca'}`,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem'
                              }}
                            >
                              <span style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: isOnline ? '#10b981' : '#ef4444',
                                display: 'inline-block'
                              }} />
                              {isOnline ? 'ONLINE' : 'OFFLINE'}
                              {isOnline && dev.latency_ms != null ? ` · ${dev.latency_ms}ms` : ''}
                            </span>
                            <span style={{
                              fontSize: '0.66rem',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '6px',
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`
                            }}>
                              {badge.label}
                            </span>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a', marginTop: '0.35rem' }}>
                          {dev.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                          {dev.model || 'Access Terminal'} • {dev.ip_address || 'LAN'}:{dev.isapi_port || 80} • Pintu #{dev.door_no || 1}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.2rem' }}>
                          📍 {linkedCourt ? linkedCourt.name : (dev.location || 'Pintu Utama')}
                        </div>
                        <div style={{
                          fontSize: '0.71rem',
                          color: isOnline ? '#047857' : '#b91c1c',
                          marginTop: '0.35rem',
                          fontWeight: 600
                        }}>
                          {isOnline
                            ? `● Terhubung${dev.latency_ms != null ? ` (${dev.latency_ms} ms)` : ''}`
                            : '● Offline — perangkat tidak terjangkau di jaringan'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoteOpenDoor(dev.id, dev.name)}
                          style={{
                            flex: 1,
                            padding: '0.6rem',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#0f766e',
                            color: '#ffffff',
                            fontWeight: 600,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem'
                          }}
                        >
                          <DoorOpen size={16} /> Buka Pintu
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDeviceModal(dev)}
                          title="Edit Perangkat"
                          style={{
                            padding: '0.6rem 0.65rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#f8fafc',
                            color: '#334155',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDevice(dev)}
                          title="Hapus Perangkat"
                          style={{
                            padding: '0.6rem 0.65rem',
                            borderRadius: '8px',
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
      </main>

      {/* MODAL: TAMBAH / EDIT DEVICE ACCESS DOOR */}
      {deviceModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 120,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '560px',
            width: '100%',
            maxHeight: '92vh',
            overflowY: 'auto',
            padding: '1.5rem',
            boxShadow: '0 24px 48px rgba(15, 23, 42, 0.35)',
            color: '#0f172a'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                  {editingDevice ? 'Edit Device Access Door' : 'Tambah Device Access Door'}
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>
                  Support Hikvision (ISAPI), Dahua (CGI), ZKTeco, ESP32 Relay, dan brand umum lainnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeviceModalOpen(false)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#475569'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveDevice} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>BRAND / PROTOKOL *</label>
                  <select
                    value={deviceForm.device_type}
                    onChange={(e) => handleBrandChange(e.target.value)}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
                  >
                    {DOOR_BRAND_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>MODEL PERANGKAT</label>
                  <input
                    type="text"
                    placeholder="Contoh: DS-K1T342MFX / ASI1212D"
                    value={deviceForm.model}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, model: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>NAMA PERANGKAT *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pintu Utama Lapangan 1"
                    value={deviceForm.name}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, name: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>ID PERANGKAT (OPSIONAL)</label>
                  <input
                    type="text"
                    disabled={Boolean(editingDevice)}
                    placeholder="Otomatis jika dikosongkan"
                    value={deviceForm.id}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, id: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', background: editingDevice ? '#f1f5f9' : '#fff' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>LAPANGAN TERHUBUNG</label>
                  <select
                    value={deviceForm.court_id}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, court_id: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.84rem' }}
                  >
                    <option value="">Semua Lapangan / Pintu Utama</option>
                    {courts.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>LOKASI PINTU</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pintu Masuk Utama"
                    value={deviceForm.location}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, location: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>IP ADDRESS / HOST *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 192.168.1.101"
                    value={deviceForm.ip_address}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, ip_address: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>PORT</label>
                  <input
                    type="number"
                    min="1"
                    max="65535"
                    value={deviceForm.isapi_port}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, isapi_port: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>DOOR / CH</label>
                  <input
                    type="number"
                    min="1"
                    max="16"
                    value={deviceForm.door_no}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, door_no: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>USERNAME</label>
                  <input
                    type="text"
                    placeholder="admin"
                    value={deviceForm.isapi_username}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, isapi_username: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>PASSWORD / API KEY</label>
                  <input
                    type="password"
                    placeholder={editingDevice ? '(Kosongkan jika tetap)' : 'Password device'}
                    value={deviceForm.api_key}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, api_key: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>DURASI RELAY (ms)</label>
                  <input
                    type="number"
                    min="1000"
                    max="30000"
                    step="500"
                    value={deviceForm.relay_duration_ms}
                    onChange={(e) => setDeviceForm(prev => ({ ...prev, relay_duration_ms: e.target.value }))}
                    style={{ width: '100%', marginTop: '0.25rem', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setDeviceModalOpen(false)}
                  style={{
                    padding: '0.6rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#334155',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingDevice}
                  style={{
                    padding: '0.6rem 1.2rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#0f766e',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  {savingDevice ? 'Menyimpan...' : (editingDevice ? 'Simpan Perubahan' : 'Tambahkan Device')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
