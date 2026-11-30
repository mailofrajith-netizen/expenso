import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authApi } from '../api/auth';
import { getToken, removeToken, setToken } from '../api/client';
import { disableReminders } from '../lib/pushReminders';
import type { AuthResponse, LoginCredentials, RegisterFamilyCredentials, User } from '../types';

export type ViewMode = 'admin' | 'user';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  viewMode: ViewMode;
  switchView: (mode: ViewMode) => void;
  login: (credentials: LoginCredentials) => Promise<{ user: User; code?: string }>;
  registerFamily: (credentials: RegisterFamilyCredentials) => Promise<{ email_verified?: boolean } | null>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser]       = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode]   = useState<ViewMode>(() => {
    return (localStorage.getItem('expenso_view_mode') as ViewMode) ?? 'admin';
  });

  useEffect(() => {
    const token = getToken();
    if (token) {
      authApi.me()
        .then((user) => setUser(user))
        .catch(() => removeToken())
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const switchView = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('expenso_view_mode', mode);
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<{ user: User; code?: string }> => {
    const response: AuthResponse = await authApi.login(credentials);
    setToken(response.token);
    setUser(response.user);
    // Default to admin view when admin logs in
    if (response.user.role === 'admin') {
      setViewMode('admin');
      localStorage.setItem('expenso_view_mode', 'admin');
    }
    return { user: response.user };
  }, []);

  const registerFamily = useCallback(async (credentials: RegisterFamilyCredentials): Promise<{ email_verified?: boolean } | null> => {
    const res = await authApi.registerFamily(credentials);
    return res ?? null;
  }, []);

  const logout = useCallback(async () => {
    // Reminders go only to devices someone is logged in on, so forget this
    // one first (needs the token, hence before the logout call).
    try {
      await disableReminders();
    } catch {
      // ignore
    }
    try {
      await authApi.logout();
    } catch {
      // ignore
    } finally {
      removeToken();
      setUser(null);
      setViewMode('admin');
      localStorage.removeItem('expenso_view_mode');
    }
  }, []);

  // isAdmin respects viewMode — admin in "user view" behaves like a regular user
  const isAdmin      = user?.role === 'admin' && viewMode === 'admin';
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <AuthContext.Provider value={{ user, isLoading, isAdmin, isSuperAdmin, viewMode, switchView, login, registerFamily, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
