import { useSyncExternalStore } from 'react';

// Light / Dark is a per-device choice kept in localStorage. Dark mode itself is
// pure CSS (`html.dark` in index.css), which also forces the orange accent.
export type ThemeMode = 'light' | 'dark';

const KEY = 'expenso_theme_mode';
const listeners = new Set<() => void>();

const read = (): ThemeMode => {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const applyThemeMode = (mode: ThemeMode = read()) => {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', mode === 'dark' ? '#111827' : '#0F7A99');
};

export const setThemeMode = (mode: ThemeMode) => {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // storage blocked — still apply for this session
  }
  applyThemeMode(mode);
  listeners.forEach((l) => l());
};

export const useThemeMode = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
  );
