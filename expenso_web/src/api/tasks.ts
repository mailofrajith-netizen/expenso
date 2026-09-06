import { apiClient } from './client';
import type { Task, TaskFilters, TaskFormData, PaginatedResponse } from '../types';

export const tasksApi = {
  list: async (filters?: TaskFilters): Promise<PaginatedResponse<Task>> => {
    const params = new URLSearchParams();
    if (filters?.status)        params.append('status', filters.status);
    if (filters?.priority)      params.append('priority', filters.priority);
    if (filters?.due_date_from) params.append('due_date_from', filters.due_date_from);
    if (filters?.due_date_to)   params.append('due_date_to', filters.due_date_to);
    if (filters?.search)        params.append('search', filters.search);
    if (filters?.page)          params.append('page', String(filters.page));
    const r = await apiClient.get<PaginatedResponse<Task>>(`/tasks?${params}`);
    return r.data;
  },

  get: async (id: number): Promise<Task> => {
    const r = await apiClient.get<Task>(`/tasks/${id}`);
    return r.data;
  },

  create: async (data: TaskFormData): Promise<Task> => {
    const r = await apiClient.post<Task>('/tasks', data);
    return r.data;
  },

  update: async (id: number, data: Partial<TaskFormData>): Promise<Task> => {
    const r = await apiClient.put<Task>(`/tasks/${id}`, data);
    return r.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/tasks/${id}`);
  },
};
