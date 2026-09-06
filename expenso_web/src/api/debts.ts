import { apiClient } from './client';
import type { DebtSummary, DebtFormData, EmiAlert } from '../types';

export const debtsApi = {
  list: async (isActive?: boolean): Promise<DebtSummary[]> => {
    const params = isActive !== undefined ? `?is_active=${isActive}` : '';
    const r = await apiClient.get<DebtSummary[]>(`/debts${params}`);
    return r.data;
  },

  get: async (id: number): Promise<DebtSummary> => {
    const r = await apiClient.get<DebtSummary>(`/debts/${id}`);
    return r.data;
  },

  create: async (data: DebtFormData): Promise<DebtSummary> => {
    const r = await apiClient.post<DebtSummary>('/debts', data);
    return r.data;
  },

  update: async (id: number, data: Partial<DebtFormData>): Promise<DebtSummary> => {
    const r = await apiClient.put<DebtSummary>(`/debts/${id}`, data);
    return r.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/debts/${id}`);
  },

  payEmi: async (id: number): Promise<DebtSummary> => {
    const r = await apiClient.patch<DebtSummary>(`/debts/${id}/pay-emi`);
    return r.data;
  },

  getEmiAlerts: async (): Promise<EmiAlert[]> => {
    const r = await apiClient.get<EmiAlert[]>('/debts/emi-alerts');
    return r.data;
  },

  recordEmiPayment: async (id: number): Promise<DebtSummary> => {
    const r = await apiClient.post<DebtSummary>(`/debts/${id}/record-emi`);
    return r.data;
  },
};
