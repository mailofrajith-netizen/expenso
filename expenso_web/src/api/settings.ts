import { apiClient } from './client';
import type { AppSettings } from '../types';

export const settingsApi = {
  get: async (): Promise<AppSettings> => {
    const r = await apiClient.get<AppSettings>('/settings');
    return r.data;
  },
  // User saves their own personal theme
  updateUser: async (data: Partial<AppSettings>): Promise<AppSettings> => {
    const r = await apiClient.put<AppSettings>('/settings', data);
    return r.data;
  },
  // Reset user's personal theme back to global defaults
  reset: async (): Promise<AppSettings> => {
    const r = await apiClient.delete<AppSettings>('/settings/reset');
    return r.data;
  },
  // Admin updates global/family defaults
  update: async (data: Partial<AppSettings>): Promise<AppSettings> => {
    const r = await apiClient.put<AppSettings>('/admin/settings', data);
    return r.data;
  },
};
