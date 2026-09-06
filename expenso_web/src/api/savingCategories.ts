import { apiClient } from './client';

export interface SavingCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
  is_active: boolean;
  family_id: number | null;
}

export const savingCategoriesApi = {
  list: async (params?: { is_active?: boolean }): Promise<SavingCategory[]> => {
    const res = await apiClient.get('/saving-categories', { params });
    return res.data as SavingCategory[];
  },
  create: async (data: { name: string; icon: string; color: string }): Promise<SavingCategory> => {
    const res = await apiClient.post('/saving-categories', data);
    return res.data as SavingCategory;
  },
  update: async (id: number, data: { name?: string; icon?: string; color?: string }): Promise<SavingCategory> => {
    const res = await apiClient.put(`/saving-categories/${id}`, data);
    return res.data as SavingCategory;
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/saving-categories/${id}`);
  },
  toggle: async (id: number): Promise<{ id: number; is_active: boolean }> => {
    const res = await apiClient.patch(`/saving-categories/${id}/toggle`);
    return res.data as { id: number; is_active: boolean };
  },
};
