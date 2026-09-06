import { apiClient } from './client';
import type { Family, FamilyMember } from '../types';

export const superAdminApi = {
  getFamilies: async (params?: { status?: string; search?: string; page?: number }) => {
    const res = await apiClient.get('/super-admin/families', { params });
    return res.data;
  },

  getFamily: async (id: number) => {
    const res = await apiClient.get(`/super-admin/families/${id}`);
    return res.data as Family & { members: FamilyMember[] };
  },

  approveFamily: async (id: number) => {
    const res = await apiClient.post(`/super-admin/families/${id}/approve`);
    return res.data;
  },

  rejectFamily: async (id: number, reason: string) => {
    const res = await apiClient.post(`/super-admin/families/${id}/reject`, { reason });
    return res.data;
  },

  getUsers: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/super-admin/users', { params });
    return res.data;
  },

  toggleUser: async (id: number) => {
    const res = await apiClient.patch(`/super-admin/users/${id}/toggle`);
    return res.data;
  },

  getAnalytics: async () => {
    const res = await apiClient.get('/super-admin/analytics');
    return res.data;
  },
};
