import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ae_hrms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [branding, setBranding] = useState({
    companyName: 'ALPHA ELEVATORS',
    legalName: 'RANALPHA ELEVATORS PRIVATE LIMITED',
    logoLightUrl: '',
    logoDarkUrl: '',
    departments: [
      'Field Operations & Installation',
      'Service & Maintenance',
      'Engineering & Design',
      'Quality & Safety',
      'Sales & Business Development',
      'Human Resources',
      'Finance & Accounts',
    ],
  });

  const refreshBranding = useCallback(async () => {
    try {
      const res = await api.get('/settings/public/branding');
      if (res.data?.data) setBranding(res.data.data);
    } catch {
      // keep defaults if server unavailable
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('ae_hrms_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('ae_hrms_user', JSON.stringify(res.data.user));
    } catch {
      localStorage.removeItem('ae_hrms_token');
      localStorage.removeItem('ae_hrms_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBranding();
    refreshUser();
  }, [refreshBranding, refreshUser]);

  const login = async ({ email, password, portal }) => {
    const res = await api.post('/auth/login', { email, password, portal });
    const { token, user: loggedInUser } = res.data;
    localStorage.setItem('ae_hrms_token', token);
    localStorage.setItem('ae_hrms_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = () => {
    localStorage.removeItem('ae_hrms_token');
    localStorage.removeItem('ae_hrms_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        branding,
        login,
        logout,
        refreshUser,
        refreshBranding,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
