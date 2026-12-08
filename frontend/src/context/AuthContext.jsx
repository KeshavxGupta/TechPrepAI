import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import TechPrepAPI, { getSessionUser, setSessionUser } from '../services/api';

const AuthContext = createContext(null);

const PROFILE_FIELDS = [
  { key: 'profilePic', label: 'Profile Picture' },
  { key: 'contact', label: 'Contact Number' },
  { key: 'dob', label: 'Date of Birth' },
  { key: 'address', label: 'Address' },
  { key: 'college', label: 'College' },
  { key: 'degree', label: 'Degree' },
  { key: 'branch', label: 'Branch' },
  { key: 'specialization', label: 'Specialization' },
  { key: 'gradYear', label: 'Graduation Year' },
  { key: 'cgpa', label: 'CGPA' },
  { key: 'marks10', label: '10th Marks' },
  { key: 'marks12', label: '12th Marks' },
  { key: 'skills', label: 'Skills' },
  { key: 'leetcode', label: 'Coding Profile Link' },
  { key: 'github', label: 'GitHub Link' },
  { key: 'linkedin', label: 'LinkedIn Link' },
  { key: 'portfolio', label: 'Portfolio Link' }
];

export function checkProfileCompleteness(user) {
  if (!user) return { complete: false, percentage: 0, missing: [] };
  let filled = 0;
  const missing = [];
  for (const f of PROFILE_FIELDS) {
    if (user[f.key] && String(user[f.key]).trim() !== '') {
      filled++;
    } else {
      missing.push(f.label);
    }
  }
  const percentage = Math.round((filled / PROFILE_FIELDS.length) * 100);
  return { complete: percentage === 100, percentage, missing };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser());
  const [loading, setLoading] = useState(false);

  const persistUser = useCallback((nextUser) => {
    setSessionUser(nextUser);
    setUser(nextUser);
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const res = await TechPrepAPI.login((email || '').trim().toLowerCase(), password || '');
      if (res.success && res.user) {
        const loggedUser = { ...res.user, token: res.token };
        persistUser(loggedUser);
        return { success: true, user: loggedUser };
      }
      return { success: false, message: res.message || 'Invalid credentials' };
    } finally {
      setLoading(false);
    }
  }, [persistUser]);

  const register = useCallback(async (userData) => {
    setLoading(true);
    try {
      const res = await TechPrepAPI.register(userData);
      if (res.success && res.user) {
        const newUser = { ...res.user, token: res.token };
        persistUser(newUser);
        return { success: true, user: newUser };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  }, [persistUser]);

  const logout = useCallback(() => {
    persistUser(null);
    try {
      sessionStorage.removeItem('techprep_current_user');
    } catch {}
  }, [persistUser]);

  const updateProfile = useCallback(async (profileData) => {
    const res = await TechPrepAPI.updateProfile({ ...profileData, email: user?.email });
    if (res.success && res.user) {
      const merged = { ...user, ...res.user };
      persistUser(merged);
      return { success: true, user: merged };
    }
    return { success: false, message: res.message || 'Profile update failed' };
  }, [user, persistUser]);

  const refreshUser = useCallback(async () => {
    if (!user?.email) return null;
    const res = await TechPrepAPI.getMe(user.email);
    if (res.success && res.user) {
      const merged = { ...user, ...res.user };
      persistUser(merged);
      return merged;
    }
    return user;
  }, [user, persistUser]);

  // Keep-alive heartbeat every 4 minutes while app is open
  useEffect(() => {
    const id = setInterval(() => {
      TechPrepAPI.pingKeepAlive().catch(() => {});
    }, 240000);
    return () => clearInterval(id);
  }, []);

  // Silently sync fresh user profile on initial mount after page refresh
  useEffect(() => {
    const session = getSessionUser();
    if (!session?.email) return;
    TechPrepAPI.getMe(session.email).then((res) => {
      if (res?.success && res.user) {
        if (res.user.suspended) {
          persistUser(null);
        } else {
          persistUser({ ...session, ...res.user });
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
        setUser: persistUser,
        checkProfileCompleteness
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
