import React from 'react';

export default function SuperAdminSidebar({ activeTab, setActiveTab, sidebarItems }) {
  return (
<aside style={{
  width: '280px',
  flexShrink: 0,
  background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 60%, #f0f9ff 100%)',
  color: '#0f172a',
  borderRight: '1px solid #e2e8f0',
  boxShadow: '6px 0 24px rgba(15, 23, 42, 0.04)',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  position: 'sticky',
  top: 0,
  height: '100vh',
  zIndex: 30
}}>
  <div>
    {/* Top Brand Logo (Diperbesar & Proporsional Tanpa Terpotong) */}
    <div style={{
      padding: '1.1rem 0.9rem 0.85rem',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '0.55rem 0.65rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        border: '1px solid #e0f2fe',
        boxShadow: '0 8px 20px rgba(2, 132, 199, 0.08)'
      }}>
        <img
          src="/logo-pjbooking.png"
          alt="PJBOOKING"
          style={{
            width: '100%',
            height: '78px',
            objectFit: 'contain',
            transform: 'scale(1.06) translateX(-4px)'
          }}
        />
      </div>
    </div>

    {/* Menu Items */}
    <nav style={{ padding: '0.5rem 0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      {sidebarItems.map(item => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '0.8rem',
              padding: '0.72rem 1rem',
              borderRadius: '12px',
              border: active ? 'none' : '1px solid transparent',
              background: active
                ? 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)'
                : 'transparent',
              color: active ? '#ffffff' : '#475569',
              fontWeight: active ? 700 : 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: active ? '0 6px 16px rgba(13, 148, 136, 0.25)' : 'none',
              transition: 'all 0.18s ease'
            }}
          >
            <Icon size={18} style={{ color: active ? '#ffffff' : '#0284c7' }} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  </div>
</aside>
  );
}
