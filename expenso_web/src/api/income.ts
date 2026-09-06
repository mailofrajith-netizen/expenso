import { apiClient } from './client';
import type { Income, IncomeFilters, IncomeFormData, PaginatedResponse } from '../types';

export const incomeApi = {
  list: async (filters?: IncomeFilters): Promise<PaginatedResponse<Income>> => {
    const params = new URLSearchParams();
    if (filters?.income_type) params.append('income_type', filters.income_type);
    if (filters?.date_from)   params.append('date_from', filters.date_from);
    if (filters?.date_to)     params.append('date_to', filters.date_to);
    if (filters?.search)      params.append('search', filters.search);
    if (filters?.page)        params.append('page', String(filters.page));
    const response = await apiClient.get<PaginatedResponse<Income>>(`/income?${params}`);
    return response.data;
  },

  get: async (id: number): Promise<Income> => {
    const r = await apiClient.get<Income>(`/income/${id}`);
    return r.data;
  },

  create: async (data: IncomeFormData): Promise<Income> => {
    const r = await apiClient.post<Income>('/income', data);
    return r.data;
  },

  update: async (id: number, data: Partial<IncomeFormData>): Promise<Income> => {
    const r = await apiClient.put<Income>(`/income/${id}`, data);
    return r.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/income/${id}`);
  },
};
