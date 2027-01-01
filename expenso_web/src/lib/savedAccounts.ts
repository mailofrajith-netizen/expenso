/**
 * Accounts signed in on this device, so the profile menu can switch between
 * them without asking for a password again.
 *
 * Every entry got here through a real login and holds that user's own token.
 * The API never lets one user open a session for another.
 */
import type { User } from '../types';

const ACCOUNTS_KEY = 'expenso_accounts';

export interface SavedAccount {
  id: number;
  name: string;
  email: string;
  role: User['role'];
  token: string;
}

export const getSavedAccounts = (): SavedAccount[] => {
  try {
    const list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((a) => a?.id && a?.token) : [];
  } catch {
    return [];
  }
};

const write = (list: SavedAccount[]): void => {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
};

/** Add the account, or refresh its details and token if already saved. */
export const saveAccount = (user: User, token: string): void => {
  // The platform super admin is never kept for one-tap switching.
  if (user.role === 'super_admin') return;
  const entry: SavedAccount = { id: user.id, name: user.name, email: user.email, role: user.role, token };
  const list = getSavedAccounts();
  write(list.some((a) => a.id === user.id)
    ? list.map((a) => (a.id === user.id ? entry : a))
    : [...list, entry]);
};

export const forgetAccount = (id: number): void => write(getSavedAccounts().filter((a) => a.id !== id));

export const forgetAccountByToken = (token: string): void =>
  write(getSavedAccounts().filter((a) => a.token !== token));

export const clearSavedAccounts = (): void => {
  try { localStorage.removeItem(ACCOUNTS_KEY); } catch { /* ignore */ }
};
