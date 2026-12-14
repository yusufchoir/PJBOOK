import React from 'react';
import { Bell, ChevronDown, LogOut, Settings } from 'lucide-react';

export default function SuperAdminTopbar({
  user,
  logout,
  dbStatus,
  notifOpen,
  setNotifOpen,
  profileMenuOpen,
  setProfileMenuOpen,
  unreadCount,
  notificationsList,
  readNotifIds,
  handleMarkAllRead,
  handleClickNotification,
  loadAllData,
  setActiveTab
}) {
  return (
    <>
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
<div style={{
  background: 'linear-gradient(120deg, #1d4ed8 0%, #0284c7 52%, #0d9488 100%)',
  padding: '1.15rem 2rem',
  color: '#ffffff',
  boxShadow: '0 4px 18px rgba(2, 132, 199, 0.14)'
}}>
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem'
  }}>
    <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', margin: 0, letterSpacing: '-0.01em' }}>
      Dashboard Pemesanan Meeting Room
    </h1>

    {/* Right Notification Bells & User Profile */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setNotifOpen(prev => !prev)}
          title="Buka Notifikasi Sistem"
          style={{
            position: 'relative',
            cursor: 'pointer',
            color: '#ffffff',
            background: notifOpen ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.16)',
            border: '1px solid rgba(255,255,255,0.28)',
            borderRadius: '10px',
            width: '38px',
            height: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease'
          }}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              background: '#ef4444',
              color: '#fff',
              fontSize: '0.62rem',
              fontWeight: 800,
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #0284c7',
              boxShadow: '0 2px 6px rgba(239,68,68,0.5)'
            }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown Panel Notifikasi */}
        {notifOpen && (
          <>
            {/* Backdrop transparan untuk menutup dropdown saat klik di luar */}
            <div
              onClick={() => setNotifOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 90
              }}
            />
            <div style={{
              position: 'absolute',
              top: '48px',
              right: 0,
              width: '370px',
              maxWidth: '90vw',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '14px',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.28)',
              border: '1px solid #e2e8f0',
              zIndex: 100,
              overflow: 'hidden'
            }}>
              {/* Header Notifikasi */}
              <div style={{
                padding: '0.9rem 1.1rem',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
                    Notifikasi Sistem
                  </span>
                  <span style={{
                    background: unreadCount > 0 ? '#fee2e2' : '#e2e8f0',
                    color: unreadCount > 0 ? '#dc2626' : '#475569',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px'
                  }}>
                    {unreadCount} Baru
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#2563eb',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: '0.2rem 0.4rem'
                      }}
                    >
                      Tandai Dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      loadAllData();
                    }}
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#1d4ed8',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: '6px',
                      padding: '0.22rem 0.5rem',
                      cursor: 'pointer'
                    }}
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {/* Daftar Item Notifikasi */}
              <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
                {notificationsList.length === 0 ? (
                  <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
                    Belum ada notifikasi aktivitas terbaru.
                  </div>
                ) : (
                  notificationsList.map(notif => {
                    const isRead = readNotifIds.includes(notif.id);
                    const badgeColor =
                      notif.type === 'warning'
                        ? { bg: '#fef3c7', text: '#d97706', dot: '#f59e0b' }
                        : notif.type === 'iot-denied'
                        ? { bg: '#fee2e2', text: '#dc2626', dot: '#ef4444' }
                        : notif.type === 'iot-success'
                        ? { bg: '#dcfce7', text: '#15803d', dot: '#10b981' }
                        : { bg: '#dbeafe', text: '#1d4ed8', dot: '#2563eb' };

                    return (
                      <div
                        key={notif.id}
                        onClick={() => handleClickNotification(notif)}
                        style={{
                          padding: '0.85rem 1.1rem',
                          borderBottom: '1px solid #f1f5f9',
                          background: isRead ? '#ffffff' : '#f0f9ff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = isRead ? '#ffffff' : '#f0f9ff'; }}
                      >
                        <div style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: isRead ? '#cbd5e1' : badgeColor.dot,
                          marginTop: '0.35rem',
                          flexShrink: 0
                        }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: '0.82rem',
                            fontWeight: isRead ? 600 : 800,
                            color: '#0f172a',
                            marginBottom: '0.2rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.4rem'
                          }}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {notif.title}
                            </span>
                            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, flexShrink: 0 }}>
                              {notif.time}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.35 }}>
                            {notif.desc}
                          </div>
                          <div style={{
                            marginTop: '0.35rem',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: badgeColor.text
                          }}>
                            Klik untuk lihat Popup Pemberitahuan ➔
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer Notifikasi */}
              <div style={{
                padding: '0.65rem 1rem',
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setActiveTab('jadwal-saya');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#0d9488',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Lihat Semua Jadwal Booking ➔
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setActiveTab('booking-baru');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Booking Baru
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Profil Super Admin + Dropdown Menu Keluar */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => {
            setNotifOpen(false);
            setProfileMenuOpen(prev => !prev);
          }}
          title="Klik untuk membuka menu profil & keluar"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            background: profileMenuOpen ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.24)',
            borderRadius: '12px',
            padding: '0.35rem 0.75rem 0.35rem 0.45rem',
            cursor: 'pointer',
            color: '#ffffff',
            textAlign: 'left',
            transition: 'all 0.18s ease'
          }}
        >
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #f59e0b, #3b82f6)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '0.88rem',
            border: '2px solid rgba(255,255,255,0.35)',
            flexShrink: 0
          }}>
            {(user?.name || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span>{user?.name || 'Super Admin Patra'}</span>
              <ChevronDown size={14} style={{ color: 'rgba(255,255,255,0.9)', transform: profileMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.82)' }}>
              super admin
            </div>
          </div>
        </button>

        {/* Dropdown saat klik Super Admin */}
        {profileMenuOpen && (
          <>
            <div
              onClick={() => setProfileMenuOpen(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 90 }}
            />
            <div style={{
              position: 'absolute',
              top: '50px',
              right: 0,
              width: '235px',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '14px',
              boxShadow: '0 18px 38px rgba(15, 23, 42, 0.24)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              zIndex: 100
            }}>
              <div style={{
                padding: '0.85rem 1rem',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a' }}>
                  {user?.name || 'Super Admin Patra'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.1rem' }}>
                  {user?.email || 'superadmin@patrabooking.com'}
                </div>
              </div>

              <div style={{ padding: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setActiveTab('pengaturan');
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.6rem 0.75rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: 'transparent',
                    color: '#334155',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <Settings size={16} style={{ color: '#0284c7' }} />
                  <span>Pengaturan Akun</span>
                </button>

                <div style={{ height: '1px', background: '#f1f5f9', margin: '0.25rem 0' }} />

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    logout();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.62rem 0.75rem',
                    borderRadius: '9px',
                    border: 'none',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#fef2f2'; }}
                >
                  <LogOut size={16} style={{ color: '#dc2626' }} />
                  <span>Keluar (Logout)</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  </div>
</div>
    </>
  );
}
