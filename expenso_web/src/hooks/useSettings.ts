import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../api/settings';
import type { AppSettings } from '../types';

function hexToRgb(hex: string) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}
function darkenHex(hex: string, amt: number): string {
  const c = hexToRgb(hex);
  if (!c) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  return `#${[c.r, c.g, c.b].map(v => clamp(v - amt).toString(16).padStart(2, '0')).join('')}`;
}
function hexToRgba(hex: string, a: number): string {
  const c = hexToRgb(hex);
  return c ? `rgba(${c.r},${c.g},${c.b},${a})` : `rgba(0,0,0,${a})`;
}

export const applyTheme = (settings: AppSettings): void => {
  const root   = document.documentElement;
  const accent = settings.sidebar_color ?? '#0F7A99';

  root.style.setProperty('--sidebar-color',       settings.sidebar_color);
  root.style.setProperty('--header-color',        settings.header_color);
  root.style.setProperty('--card-networth-color', settings.card_networth_color);
  root.style.setProperty('--card-income-color',   settings.card_income_color);
  root.style.setProperty('--card-expenses-color', settings.card_expenses_color);
  root.style.setProperty('--card-balance-color',  settings.card_balance_color);
  root.style.setProperty('--card-savings-color',  settings.card_savings_color);
  root.style.setProperty('--card-emi-color',      settings.card_emi_color);
  root.style.setProperty('--card-budget-color',   settings.card_budget_color);

  // Accent color — derived from sidebar, used for buttons, links, inputs
  root.style.setProperty('--accent',        accent);
  root.style.setProperty('--accent-hover',  darkenHex(accent, 22));
  root.style.setProperty('--accent-dark',   darkenHex(accent, 38));
  root.style.setProperty('--accent-light',  hexToRgba(accent, 0.08));
  root.style.setProperty('--accent-ring',   hexToRgba(accent, 0.20));
};

export const useSettings = () =>
  useQuery({
    queryKey: ['app-settings'],
    queryFn: settingsApi.get,
    staleTime: Infinity, // settings rarely change
  });

// Admin: updates global/family-wide defaults
export const useUpdateSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (newSettings) => {
      qc.setQueryData(['app-settings'], newSettings);
      applyTheme(newSettings);
    },
  });
};

// All users: saves their own personal theme
export const useUpdateUserSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.updateUser,
    onSuccess: (newSettings) => {
      qc.setQueryData(['app-settings'], newSettings);
      applyTheme(newSettings);
    },
  });
};

// All users: reset personal theme to global defaults
export const useResetSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.reset,
    onSuccess: (newSettings) => {
      qc.setQueryData(['app-settings'], newSettings);
      applyTheme(newSettings);
    },
  });
};
