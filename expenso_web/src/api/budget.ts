import { apiClient } from './client';
import type { BudgetFormData, BudgetStatus } from '../types';

export const budgetApi = {
  list: async (): Promise<BudgetStatus[]> => {
    const r = await apiClient.get<BudgetStatus[]>('/budgets');
    return r.data;
  },

  summary: async (): Promise<BudgetStatus[]> => {
    const r = await apiClient.get<BudgetStatus[]>('/budgets/summary');
    return r.data;
  },

  save: async (data: BudgetFormData): Promise<void> => {
    await apiClient.post('/budgets', data);
  },

  remove: async (categoryId: number): Promise<void> => {
    await apiClient.delete(`/budgets/${categoryId}`);
  },

  // Admin
  adminList: async (): Promise<BudgetStatus[]> => {
    const r = await apiClient.get<BudgetStatus[]>('/admin/budgets');
    return r.data;
  },

  adminSave: async (data: BudgetFormData): Promise<void> => {
    await apiClient.post('/admin/budgets', data);
  },

  adminRemove: async (categoryId: number): Promise<void> => {
    await apiClient.delete(`/admin/budgets/${categoryId}`);
  },
};
