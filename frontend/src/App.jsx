import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import CustomerBookingPage from './pages/CustomerBookingPage';
import IoTSimulatorPage from './pages/IoTSimulatorPage';
import AdminDashboard from './pages/AdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import LoginPage from './pages/LoginPage';
import PJBookMobileApp from './pages/PJBookMobileApp';
import { Activity, ShieldCheck, Cpu } from 'lucide-react';

function MainApp() {
  const path = window.location.pathname.toLowerCase();
  const port = window.location.port;

  // 1. PORTAL KHUSUS SUPER ADMIN (http://localhost:5052 atau /superadmin)
  const isSuperAdminPortal =
    port === '5052' ||
    path.startsWith('/superadmin') ||
    path.startsWith('/super-admin');

  // 2. PORTAL KHUSUS ADMIN KASIR / OPERASIONAL (http://localhost:5051 atau /admin)
  const isStaffAdminPortal =
    port === '5051' ||
    (path.startsWith('/admin') && !path.startsWith('/superadmin'));

  // 3. TERMINAL AKSES PINTU HIKVISION DS-K1T342MFX (/access-control)
  const isStandaloneTerminal =
    path.startsWith('/access-control') ||
    path.startsWith('/terminal') ||
    path.startsWith('/hikvision');

  // 4. APLIKASI MOBILE CUSTOMER PJBOOK (/pjbook)
  const isPJBookMobile =
    path.startsWith('/pjbook') ||
    path.startsWith('/mobile');

  const [activePage, setActivePage] = useState('booking');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { isAuthenticated } = useAuth();

  if (isSuperAdminPortal) {
    return <SuperAdminDashboard />;
  }

  if (isStaffAdminPortal) {
    return <AdminDashboard />;
  }

  if (isPJBookMobile) {
    return <PJBookMobileApp />;
  }

  if (isStandaloneTerminal) {
    // Simulasi web dinonaktifkan - dialihkan langsung ke Hardware Fisik Hikvision (10.2.11.20)
    window.location.replace('/');
    return null;
  }

  // 5. PORTAL UTAMA CUSTOMER BOOKING (http://localhost:5050)
  return (
    <div className="app-container">
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
      />

      <main className="main-content">
        {!isAuthenticated ? (
          <LoginPage onSuccess={() => setActivePage('booking')} />
        ) : (
          <CustomerBookingPage
            activePage={activePage}
            setActivePage={setActivePage}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onOpenIoTSimulator={() => window.open('/access-control', '_blank')}
          />
        )}
      </main>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('[React ErrorBoundary Caught]', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0f172a',
          color: '#ffffff',
          padding: '2rem',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
        }}>
          <div style={{
            maxWidth: '560px',
            width: '100%',
            background: '#1e293b',
            borderRadius: '16px',
            padding: '2.25rem',
            border: '1px solid #334155',
            boxShadow: '0 24px 48px rgba(0,0,0,0.5)'
          }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f43f5e', margin: '0 0 0.75rem' }}>
              Terjadi Kesalahan Render Sesi
            </h2>
            <div style={{
              background: '#0f172a',
              padding: '0.85rem 1rem',
              borderRadius: '8px',
              border: '1px solid #334155',
              fontSize: '0.82rem',
              fontFamily: 'monospace',
              color: '#fda4af',
              marginBottom: '1.25rem',
              wordBreak: 'break-all'
            }}>
              {this.state.error?.message || 'Error tidak diketahui'}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  try { localStorage.clear(); } catch(e) {}
                  window.location.reload();
                }}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0284c7',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Reset Sesi & Muat Ulang
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  border: '1px solid #64748b',
                  background: 'transparent',
                  color: '#cbd5e1',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Refresh Halaman
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
