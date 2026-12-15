import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getStorageKeys, getPortalType } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { tokenKey, userKey } = getStorageKeys();
  const portalType = getPortalType(); // 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN'

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(userKey);
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return JSON.parse(saved);
    } catch (e) {
      console.warn('[AuthContext] Invalid cached user session, resetting:', e);
      try { localStorage.removeItem(userKey); } catch (_) {}
      return null;
    }
  });
  const [token, setToken] = useState(() => {
    try {
      const saved = localStorage.getItem(tokenKey);
      return (saved && saved !== 'undefined' && saved !== 'null') ? saved : null;
    } catch (e) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verify() {
      if (token) {
        try {
          const res = await api.getMe();
          if (res.success && res.user) {
            setUser(res.user);
            localStorage.setItem(userKey, JSON.stringify(res.user));
          } else {
            logout();
          }
        } catch (e) {
          console.error('[Auth Verify Failed]', e);
        }
      }
      setLoading(false);
    }
    verify();
  }, [token]);

  const saveSession = (res) => {
    if (res.success && res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem(tokenKey, res.token);
      localStorage.setItem(userKey, JSON.stringify(res.user));
      if (portalType === 'CUSTOMER') {
        localStorage.setItem('pjbook_name', res.user.name || '');
        localStorage.setItem('pjbook_email', res.user.email || '');
        if (res.user.phone) localStorage.setItem('pjbook_phone', res.user.phone);
      }
    }
    return res;
  };

  const login = async (email, password) => {
    const res = await api.login(email, password);
    if (res.success && res.user) {
      // Validasi pemisahan portal agar tidak rancu antara Admin & Super Admin & Customer
      if (portalType === 'SUPER_ADMIN' && res.user.role !== 'SUPER_ADMIN') {
        return {
          success: false,
          message: 'Akses ditolak: Portal ini khusus untuk akun SUPER ADMIN.'
        };
      }
      if (portalType === 'ADMIN' && res.user.role !== 'ADMIN') {
        return {
          success: false,
          message: 'Akses ditolak: Portal ini khusus untuk akun ADMIN Operasional / Kasir.'
        };
      }
    }
    return saveSession(res);
  };

  const register = async ({ name, email, password, phone }) => {
    const res = await api.register({ name, email, password, phone });
    return res;
  };

  const loginWithGoogle = async ({ email, name, phone }) => {
    const res = await api.loginWithGoogle({ email, name, phone });
    return saveSession(res);
  };

  const updateProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    if (res?.success && res.user) {
      setUser(res.user);
      localStorage.setItem(userKey, JSON.stringify(res.user));
      if (portalType === 'CUSTOMER' && res.user.phone) {
        localStorage.setItem('pjbook_phone', res.user.phone);
      }
    }
    return res;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
  };

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin = user?.role === 'ADMIN';
  const isCustomer = user?.role === 'CUSTOMER';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        portalType,
        isAuthenticated: !!user,
        isSuperAdmin,
        isAdmin,
        isCustomer,
        login,
        register,
        loginWithGoogle,
        updateProfile,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
