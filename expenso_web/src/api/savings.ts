import { apiClient } from './client';
import type { LumpsumFormData, Saving, SavingFilters, SavingFormData, PaginatedResponse } from '../types';

export const savingsApi = {
  list: async (filters?: SavingFilters): Promise<PaginatedResponse<Saving>> => {
    const params = new URLSearchParams();
    if (filters?.type)                    params.append('type', filters.type);
    if (filters?.date_from)               params.append('date_from', filters.date_from);
    if (filters?.date_to)                 params.append('date_to', filters.date_to);
    if (filters?.search)                  params.append('search', filters.search);
    if (filters?.page)                    params.append('page', String(filters.page));
    if (filters?.is_lumpsum !== undefined) params.append('is_lumpsum', String(filters.is_lumpsum));
    const response = await apiClient.get<PaginatedResponse<Saving>>(`/savings?${params}`);
    return response.data;
  },

  get: async (id: number): Promise<Saving> => {
    const r = await apiClient.get<Saving>(`/savings/${id}`);
    return r.data;
  },

  create: async (data: SavingFormData): Promise<Saving> => {
    const r = await apiClient.post<Saving>('/savings', data);
    return r.data;
  },

  update: async (id: number, data: Partial<SavingFormData>): Promise<Saving> => {
    const r = await apiClient.put<Saving>(`/savings/${id}`, data);
    return r.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/savings/${id}`);
  },

  createLumpsum: async (data: LumpsumFormData): Promise<Saving> => {
    const r = await apiClient.post<Saving>('/savings', { ...data, is_lumpsum: true, is_recurring: false });
    return r.data;
  },

  updateLumpsum: async (id: number, data: Partial<LumpsumFormData>): Promise<Saving> => {
    const r = await apiClient.put<Saving>(`/savings/${id}`, data);
    return r.data;
  },
};
