import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Cpu, QrCode, Key, CheckCircle2, XCircle, Clock, ShieldAlert, Sparkles, RefreshCw, ExternalLink, ArrowLeft, Eye, EyeOff } from 'lucide-react';

export default function IoTSimulatorPage({ onGoToBooking, isStandalone = false }) {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [accessMethod, setAccessMethod] = useState('PIN'); // Default to 'PIN' so user can directly type real PIN

  // Input states
  const [qrInput, setQrInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [recentTickets, setRecentTickets] = useState([]);
  const [showTicketHelper, setShowTicketHelper] = useState(true);

  // Allow testing real PINs even outside strict start_time/end_time window
  const [bypassTimeWindow, setBypassTimeWindow] = useState(true);

  // Hardware Simulation States
  const [doorState, setDoorState] = useState('LOCKED'); // 'LOCKED', 'UNLOCKED', 'DENIED'
  const [validationResult, setValidationResult] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live clock for Hikvision DS-K1T342MFX screen
  useEffect(() => {
    const clock = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  // Load registered Hikvision DS-K1T342MFX devices and available tickets
  const loadData = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const gateParam = params.get('gate');
      const courtParam = params.get('court_id');

      const devRes = await api.getIoTDevices();
      if (devRes.success && devRes.data.length > 0) {
        setDevices(devRes.data);
        if (!selectedDevice) {
          const matchedGate = gateParam
            ? devRes.data.find(d => d.id === gateParam)
            : courtParam
              ? devRes.data.find(d => Number(d.court_id) === Number(courtParam))
              : null;
          setSelectedDevice(matchedGate || devRes.data[0]);
        }
      }

      const bookRes = await api.getBookings();
      if (bookRes.success) {
        const ticketsList = [];
        for (const b of bookRes.data.slice(0, 12)) {
          try {
            const detail = await api.getBookingById(b.id);
            if (detail.success && detail.data.ticket) {
              ticketsList.push({
                booking_id: b.id,
                customer_name: b.customer_name,
                court_name: b.court_name,
                court_id: b.court_id,
                start_time: b.start_time,
                end_time: b.end_time,
                booking_date: b.booking_date,
                status: b.status,
                ticket: detail.data.ticket
              });
            }
          } catch (e) {}
        }
        setRecentTickets(ticketsList);
      }
    } catch (err) {
      console.error('[Hikvision Terminal Load Error]', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Countdown timer for relay unlock
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (countdown === 0 && doorState === 'UNLOCKED') {
      setDoorState('LOCKED');
    }
    return () => clearTimeout(timer);
  }, [countdown, doorState]);

  // Audio simulation for Hikvision DS-K1T342MFX voice/buzzer & touch keypad
  const playBeep = (type = 'success') => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
        osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.1); // D6
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else if (type === 'denied') {
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else {
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      }
    } catch (e) {}
  };

  const handleValidate = async (credentialToUse = null, methodToUse = null, overrideDevice = null) => {
    const method = methodToUse || accessMethod;
    const cred = credentialToUse !== null ? credentialToUse : (method === 'QR_CODE' ? qrInput : pinInput);
    const activeDev = overrideDevice || selectedDevice;

    if (!activeDev) {
      alert('Pilih gerbang terminal Hikvision DS-K1T342MFX terlebih dahulu.');
      return;
    }
    if (!cred || !cred.trim()) {
      alert(`Masukkan ${method === 'QR_CODE' ? 'Token QR Code' : 'PIN 6 Digit'} terlebih dahulu.`);
      return;
    }

    setIsVerifying(true);
    setValidationResult(null);

    try {
      const res = await api.validateIoTAccess({
        device_id: activeDev.id,
        device_key: activeDev.api_key,
        access_method: method,
        credential: cred.trim(),
        bypass_time_window: bypassTimeWindow
      });

      setValidationResult(res);

      if (res.status === 'GRANTED' && res.relay_trigger) {
        playBeep('success');
        setDoorState('UNLOCKED');
        const durationSec = Math.round((res.open_duration_ms || 5000) / 1000);
        setCountdown(durationSec);
      } else {
        playBeep('denied');
        setDoorState('DENIED');
        setTimeout(() => {
          setDoorState('LOCKED');
        }, 3500);
      }
    } catch (err) {
      playBeep('denied');
      setDoorState('DENIED');
      setValidationResult({
        status: 'DENIED',
        message: 'Koneksi ke backend middleware gagal.'
      });
      setTimeout(() => setDoorState('LOCKED'), 3500);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleKeypadPress = (val) => {
    playBeep('click');
    if (val === 'C') {
      setPinInput('');
      setValidationResult(null);
    } else if (val === '#') {
      if (pinInput.length >= 4) {
        handleValidate(pinInput, 'PIN');
      }
    } else {
      if (pinInput.length < 6) {
        const nextPin = pinInput + val;
        setPinInput(nextPin);
        if (nextPin.length === 6) {
          // Auto submit on 6 digits
          setTimeout(() => handleValidate(nextPin, 'PIN'), 200);
        }
      }
    }
  };

  // Support keyboard numeric typing when testing PIN on `/access-control`
  useEffect(() => {
    const onKeyDown = (e) => {
      if (accessMethod !== 'PIN') return;
      if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (/^[0-9]$/.test(e.key)) {
        handleKeypadPress(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Escape') {
        handleKeypadPress('C');
      } else if (e.key === 'Enter') {
        handleKeypadPress('#');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accessMethod, pinInput, selectedDevice, bypassTimeWindow]);

  const fillTicket = (t) => {
    // Otomatis sesuaikan terminal pintu dengan lapangan pada tiket yang diklik
    const matchingDev = devices.find(d => Number(d.court_id) === Number(t.court_id)) || selectedDevice;
    if (matchingDev && (!selectedDevice || matchingDev.id !== selectedDevice.id)) {
      setSelectedDevice(matchingDev);
    }

    if (accessMethod === 'QR_CODE') {
      setQrInput(t.ticket.qr_token);
      handleValidate(t.ticket.qr_token, 'QR_CODE', matchingDev);
    } else {
      setPinInput(t.ticket.pin_code);
      handleValidate(t.ticket.pin_code, 'PIN', matchingDev);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        paddingBottom: isStandalone ? '1rem' : 0,
        borderBottom: isStandalone ? '1px solid var(--border-subtle)' : 'none'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
            <span className="badge badge-info">
              <Cpu size={14} /> HIKVISION MINMOE TERMINAL
            </span>
            <span className="badge badge-success">
              DS-K1T342MFX (ISAPI & Webhook)
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: '#e2e8f0' }}>
              <Clock size={12} style={{ marginRight: '4px' }} />
              {currentTime.toLocaleTimeString('id-ID')} WIB
            </span>
          </div>
          <h1 style={{ fontSize: isStandalone ? '1.65rem' : '1.85rem' }}>
            Terminal Akses Pintu Hikvision DS-K1T342MFX
          </h1>
          <p style={{ fontSize: '0.9rem' }}>
            Ketik langsung <strong>PIN 6 Digit</strong> dari E-Tiket Anda pada layar sentuh atau keyboard, atau pindai <strong>QR Code</strong> untuk membuka kunci pintu lapangan.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {!isStandalone ? (
            <a
              href={`/access-control${selectedDevice ? `?gate=${selectedDevice.id}` : ''}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} /> Buka Link Khusus Terminal (/access-control)
            </a>
          ) : (
            <a
              href="/"
              className="btn btn-outline btn-sm"
              style={{ textDecoration: 'none' }}
            >
              <ArrowLeft size={14} /> Kembali ke Web Booking
            </a>
          )}

          <button onClick={loadData} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} /> Refresh Data
          </button>
        </div>
      </div>

      {/* Mode Validasi Jam Bar */}
      <div style={{
        background: 'rgba(16, 185, 129, 0.08)',
        border: '1px solid rgba(16, 185, 129, 0.25)',
        borderRadius: '12px',
        padding: '0.75rem 1.1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem' }}>
          <span style={{ fontSize: '1.1rem' }}>🔑</span>
          <div>
            <strong style={{ color: '#fff' }}>Mode Uji Real PIN: </strong>
            <span style={{ color: 'var(--text-muted)' }}>
              {bypassTimeWindow
                ? 'Aktif (Semua PIN tiket yang terdaftar dapat langsung diuji membuka pintu tanpa terhalang jam sesi)'
                : 'Ketat Sesuai Jam Booking (Hanya membuka pintu 15 menit sebelum s/d 10 menit setelah jam sesi)'}
            </span>
          </div>
        </div>

        <label style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.8rem',
          fontWeight: 700,
          color: bypassTimeWindow ? '#34d399' : '#94a3b8',
          cursor: 'pointer',
          background: '#090d16',
          padding: '0.45rem 0.85rem',
          borderRadius: '8px',
          border: '1px solid rgba(255,255,255,0.12)'
        }}>
          <input
            type="checkbox"
            checked={bypassTimeWindow}
            onChange={(e) => setBypassTimeWindow(e.target.checked)}
          />
          Izinkan Uji PIN di Luar Jam Sesi
        </label>
      </div>

      {/* Main Simulation Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(360px, 1.2fr)', gap: '2rem' }}>
        
        {/* Left: Physical Door / Turnstile Visualizer */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          
          {/* Header Device Selector */}
          <div>
            <label className="form-label">PILIH TERMINAL HIKVISION DS-K1T342MFX (GATE LAPANGAN):</label>
            <select 
              className="form-select"
              value={selectedDevice ? selectedDevice.id : ''}
              onChange={(e) => {
                const found = devices.find(d => d.id === e.target.value);
                setSelectedDevice(found || null);
                setValidationResult(null);
                setDoorState('LOCKED');
              }}
            >
              {devices.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.ip_address} - {d.model || d.device_type})
                </option>
              ))}
            </select>
            {selectedDevice && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <span>📍 {selectedDevice.location}</span>
                <span>🌐 IP: {selectedDevice.ip_address}</span>
                <span>🚪 Door #{selectedDevice.door_no || 1} (COM/NO/NC)</span>
                <span>⏱️ Open: {selectedDevice.relay_duration_ms / 1000}s</span>
              </div>
            )}
          </div>

          {/* Visual Interactive Door / Barrier Graphic */}
          <div style={{
            background: '#090d16',
            borderRadius: '16px',
            border: '2px solid',
            borderColor: doorState === 'UNLOCKED' 
              ? '#10b981' 
              : doorState === 'DENIED' 
                ? '#f43f5e' 
                : 'rgba(255, 255, 255, 0.1)',
            padding: '2rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '260px',
            transition: 'all 0.3s ease',
            position: 'relative',
            boxShadow: doorState === 'UNLOCKED' 
              ? '0 0 30px rgba(16, 185, 129, 0.4)' 
              : doorState === 'DENIED' 
                ? '0 0 30px rgba(244, 63, 94, 0.4)' 
                : 'inset 0 2px 10px rgba(0,0,0,0.5)'
          }}>

            {/* LED Status Light */}
            <div style={{ display: 'flex', gap: '1.5rem', position: 'absolute', top: '16px', right: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: doorState === 'UNLOCKED' ? '#10b981' : '#1e293b',
                  boxShadow: doorState === 'UNLOCKED' ? '0 0 12px #10b981' : 'none'
                }}></div>
                <span style={{ fontSize: '0.7rem', color: doorState === 'UNLOCKED' ? '#34d399' : 'var(--text-dim)' }}>GRANTED</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: doorState === 'DENIED' ? '#f43f5e' : '#1e293b',
                  boxShadow: doorState === 'DENIED' ? '0 0 12px #f43f5e' : 'none'
                }}></div>
                <span style={{ fontSize: '0.7rem', color: doorState === 'DENIED' ? '#fb7185' : 'var(--text-dim)' }}>DENIED</span>
              </div>
            </div>

            {/* Animated Barrier Graphic */}
            <div style={{ margin: '1.5rem 0', textAlign: 'center' }}>
              <div style={{
                width: '120px',
                height: '120px',
                margin: '0 auto',
                borderRadius: '50%',
                background: doorState === 'UNLOCKED' 
                  ? 'rgba(16, 185, 129, 0.15)' 
                  : doorState === 'DENIED' 
                    ? 'rgba(244, 63, 94, 0.15)' 
                    : 'rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
                transform: doorState === 'UNLOCKED' ? 'scale(1.08)' : 'scale(1)'
              }}>
                {doorState === 'UNLOCKED' ? (
                  <CheckCircle2 size={64} style={{ color: '#10b981' }} />
                ) : doorState === 'DENIED' ? (
                  <XCircle size={64} style={{ color: '#f43f5e' }} />
                ) : (
                  <div style={{
                    fontSize: '2.5rem',
                    color: '#64748b'
                  }}>🔒</div>
                )}
              </div>

              <div style={{ marginTop: '1rem' }}>
                <div style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: doorState === 'UNLOCKED' 
                    ? '#34d399' 
                    : doorState === 'DENIED' 
                      ? '#fb7185' 
                      : '#94a3b8'
                }}>
                  {doorState === 'UNLOCKED' && `PINTU TERBUKA (${countdown}s)`}
                  {doorState === 'DENIED' && 'AKSES DITOLAK'}
                  {doorState === 'LOCKED' && 'PINTU TERKUNCI (STANDBY)'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                  {doorState === 'UNLOCKED' && 'ISAPI RemoteControl Door #1 Relay COM-NO Active'}
                  {doorState === 'DENIED' && 'Hikvision Voice Prompt: Access Denied / Door Locked'}
                  {doorState === 'LOCKED' && 'Menunggu pemindaian QR Code atau pengetikan PIN 6 digit'}
                </div>
              </div>
            </div>

            {/* Response Banner */}
            {validationResult && (
              <div style={{
                width: '100%',
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: validationResult.status === 'GRANTED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                border: `1px solid ${validationResult.status === 'GRANTED' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
                fontSize: '0.85rem'
              }}>
                <div style={{ fontWeight: 700, color: validationResult.status === 'GRANTED' ? '#34d399' : '#fb7185' }}>
                  {validationResult.message}
                </div>
                {validationResult.customer_name && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-main)', marginTop: '0.25rem' }}>
                    👤 {validationResult.customer_name} | 🏸 {validationResult.court_name}
                  </div>
                )}
                {validationResult.denial_reason && (
                  <div style={{ fontSize: '0.75rem', color: '#fda4af', marginTop: '0.25rem' }}>
                    ⚠️ Alasan Penolakan: <code>{validationResult.denial_reason}</code>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Hikvision DS-K1T342MFX 4.3" Touch Keypad / QR Scanner Controls */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Method Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', background: '#0b1120', padding: '0.35rem', borderRadius: '12px' }}>
            <button
              onClick={() => setAccessMethod('PIN')}
              style={{
                flex: 1,
                padding: '0.6rem',
                borderRadius: '8px',
                border: 'none',
                background: accessMethod === 'PIN' ? 'var(--primary)' : 'transparent',
                color: accessMethod === 'PIN' ? '#fff' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <Key size={16} /> Keypad PIN 6 Digit
            </button>

            <button
              onClick={() => setAccessMethod('QR_CODE')}
              style={{
                flex: 1,
                padding: '0.6rem',
                borderRadius: '8px',
                border: 'none',
                background: accessMethod === 'QR_CODE' ? 'var(--primary)' : 'transparent',
                color: accessMethod === 'QR_CODE' ? '#fff' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <QrCode size={16} /> Scan QR Code
            </button>
          </div>

          {/* Mode 1: QR Code Scanner */}
          {accessMethod === 'QR_CODE' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">INPUT / TEMPEL TOKEN QR CODE TIKET:</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: PATRA-BADM01-TCK98217"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}
                />
              </div>

              <button
                onClick={() => handleValidate()}
                disabled={isVerifying || !qrInput.trim()}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                <QrCode size={18} />
                {isVerifying ? 'Memverifikasi ke DS-K1T342MFX...' : 'Trigger Scan QR Code'}
              </button>
            </div>
          )}

          {/* Mode 2: 4.3" Touch Screen Keypad PIN */}
          {accessMethod === 'PIN' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              
              {/* PIN Display */}
              <div style={{
                width: '100%',
                background: '#090d16',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>PIN (6 Digit):</span>
                <span style={{
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  letterSpacing: '0.3em',
                  fontFamily: 'monospace',
                  color: 'var(--primary)'
                }}>
                  {pinInput ? pinInput : '______'}
                </span>
                <button
                  onClick={() => {
                    setPinInput('');
                    setValidationResult(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-dim)',
                    cursor: 'pointer',
                    fontSize: '0.75rem'
                  }}
                >
                  Clear
                </button>
              </div>

              {/* Physical Keypad Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.65rem',
                width: '100%',
                maxWidth: '280px'
              }}>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '#'].map((k) => (
                  <button
                    key={k}
                    onClick={() => handleKeypadPress(k)}
                    style={{
                      height: '52px',
                      background: k === '#' ? 'linear-gradient(135deg, #10b981, #059669)' : k === 'C' ? '#334155' : '#1e293b',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '10px',
                      fontSize: '1.2rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.1s ease',
                      boxShadow: '0 3px 6px rgba(0,0,0,0.3)'
                    }}
                    onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.95)'}
                    onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textAlign: 'center' }}>
                Ketik 6 digit PIN (bisa langsung dari keyboard angka Anda) atau tekan <strong>#</strong> untuk submit.
              </div>
            </div>
          )}

          {/* Quick-Test Tickets from Current Bookings */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Sparkles size={14} style={{ color: 'var(--accent-amber)' }} />
                DAFTAR TIKET & PIN AKTIF SAAT INI:
              </div>
              <button
                onClick={() => setShowTicketHelper(prev => !prev)}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}
              >
                {showTicketHelper ? <><EyeOff size={12} /> Sembunyikan</> : <><Eye size={12} /> Tampilkan PIN</>}
              </button>
            </div>

            {showTicketHelper && (
              recentTickets.length === 0 ? (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  Belum ada tiket aktif. Lakukan pemesanan di halaman Booking terlebih dahulu.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '190px', overflowY: 'auto' }}>
                  {recentTickets.map(t => (
                    <div
                      key={t.booking_id}
                      onClick={() => fillTicket(t)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.5rem 0.75rem',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        transition: 'var(--transition)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                    >
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {t.customer_name} ({t.court_name.split('(')[0]})
                        </div>
                        <div style={{ color: 'var(--text-dim)' }}>
                          Jam: {t.start_time.slice(0,5)} - {t.end_time.slice(0,5)} | PIN: <strong style={{ color: 'var(--primary)', fontSize: '0.85rem' }}>{t.ticket.pin_code}</strong>
                        </div>
                      </div>
                      <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>
                        Uji PIN ➔
                      </span>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
