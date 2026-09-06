import { apiClient } from './client';
import type { BudgetAlert, Expense, ExpenseFilters, ExpenseFormData, PaginatedResponse } from '../types';

export const expensesApi = {
  list: async (filters?: ExpenseFilters): Promise<PaginatedResponse<Expense>> => {
    const params = new URLSearchParams();
    if (filters?.category_id) params.append('category_id', String(filters.category_id));
    if (filters?.payment_method) params.append('payment_method', filters.payment_method);
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));

    const response = await apiClient.get<PaginatedResponse<Expense>>(`/expenses?${params.toString()}`);
    return response.data;
  },

  get: async (id: number): Promise<Expense> => {
    const response = await apiClient.get<Expense>(`/expenses/${id}`);
    return response.data;
  },

  create: async (data: ExpenseFormData): Promise<{ expense: Expense; budget_alert: BudgetAlert | null }> => {
    const response = await apiClient.post<{ expense: Expense; budget_alert: BudgetAlert | null }>('/expenses', data);
    return response.data;
  },

  update: async (id: number, data: Partial<ExpenseFormData>): Promise<{ expense: Expense; budget_alert: BudgetAlert | null }> => {
    const response = await apiClient.put<{ expense: Expense; budget_alert: BudgetAlert | null }>(`/expenses/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/expenses/${id}`);
  },
};
