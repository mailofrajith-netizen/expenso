import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authApi } from '../api/auth';
import { getToken, removeToken, setToken, TOKEN_STORAGE_KEY } from '../api/client';
import { useQueryClient } from '@tanstack/react-query';
import { markUnlocked, removeLock } from '../lib/appLock';
import { disableReminders } from '../lib/pushReminders';
import { clearSavedAccounts, forgetAccount, getSavedAccounts, saveAccount, type SavedAccount } from '../lib/savedAccounts';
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
  /** Signs out every account saved on this device. */
  logout: () => Promise<void>;
  /** Other accounts signed in on this device. */
  otherAccounts: SavedAccount[];
  /** Sign in to another account and switch to it. Reloads the app. */
  addAccount: (credentials: LoginCredentials) => Promise<void>;
  /** Switch to a saved account. Resolves false if it has to sign in again. */
  switchAccount: (account: SavedAccount, view?: ViewMode) => Promise<boolean>;
  /** Sign a saved account out of this device. */
  removeAccount: (account: SavedAccount) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Make another account the active one. The full page load is deliberate: it
 * drops every cached query, so no data from the previous account can show.
 */
const activate = (user: User, token: string, view: ViewMode = 'admin') => {
  saveAccount(user, token);
  setToken(token);
  localStorage.setItem('expenso_view_mode', view);
  window.location.assign(user.role === 'admin' && view === 'admin' ? '/admin' : '/dashboard');
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser]       = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode]   = useState<ViewMode>(() => {
    return (localStorage.getItem('expenso_view_mode') as ViewMode) ?? 'admin';
  });

  const [accounts, setAccounts] = useState<SavedAccount[]>(getSavedAccounts);

  useEffect(() => {
    const token = getToken();
    if (token) {
      authApi.me()
        .then((user) => {
          setUser(user);
          saveAccount(user, token);
          setAccounts(getSavedAccounts());
        })
        .catch(() => removeToken())
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  // Another tab switched or signed out: reload, or this tab would keep showing
  // one account while saving entries under the other.
  useEffect(() => {
    if (!user) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_STORAGE_KEY && e.newValue !== e.oldValue) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user]);

  const switchView = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('expenso_view_mode', mode);
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<{ user: User; code?: string }> => {
    const response: AuthResponse = await authApi.login(credentials);
    queryClient.clear(); // nothing from an earlier session may show
    markUnlocked();      // the password was just given
    setToken(response.token);
    setUser(response.user);
    saveAccount(response.user, response.token);
    setAccounts(getSavedAccounts());
    // Default to admin view when admin logs in
    if (response.user.role === 'admin') {
      setViewMode('admin');
      localStorage.setItem('expenso_view_mode', 'admin');
    }
    return { user: response.user };
  }, []);

  const addAccount = useCallback(async (credentials: LoginCredentials) => {
    const { user: next, token } = await authApi.login(credentials);
    if (next.role === 'super_admin') {
      await authApi.logout(token).catch(() => undefined);
      throw new Error('The super admin account cannot be added here. Log out and sign in to it instead.');
    }
    activate(next, token);
  }, []);

  const switchAccount = useCallback(async (account: SavedAccount, view?: ViewMode): Promise<boolean> => {
    try {
      activate(await authApi.me(account.token), account.token, view);
      return true;
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      // Expired, password changed or deactivated. Anything else (e.g. offline)
      // leaves the account saved so it can be retried.
      if (status !== 401 && status !== 403) throw err;
      forgetAccount(account.id);
      setAccounts(getSavedAccounts());
      return false;
    }
  }, []);

  const removeAccount = useCallback(async (account: SavedAccount) => {
    await authApi.logout(account.token).catch(() => undefined);
    forgetAccount(account.id);
    setAccounts(getSavedAccounts());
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
    const active = getToken();
    await Promise.all(
      getSavedAccounts()
        .filter((a) => a.token !== active)
        .map((a) => authApi.logout(a.token).catch(() => undefined)),
    );
    try {
      await authApi.logout();
    } catch {
      // ignore
    } finally {
      clearSavedAccounts();
      removeLock();
      queryClient.clear();
      setAccounts([]);
      removeToken();
      setUser(null);
      setViewMode('admin');
      localStorage.removeItem('expenso_view_mode');
    }
  }, []);

  // isAdmin respects viewMode — admin in "user view" behaves like a regular user
  const isAdmin      = user?.role === 'admin' && viewMode === 'admin';
  const isSuperAdmin = user?.role === 'super_admin';

  const otherAccounts = accounts.filter((a) => a.id !== user?.id);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAdmin, isSuperAdmin, viewMode, switchView, login, registerFamily, logout, otherAccounts, addAccount, switchAccount, removeAccount }}>
      {children}
    </AuthContext.Provider>
  );
};
