import { apiClient } from './client';
import type { AdminAnalytics, AdminIncomeFilters, Expense, ExpenseFilters, Income, PaginatedResponse, User } from '../types';

export interface AdminBudgetCategory {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
  is_active: boolean;
  budget_limit: string | null;
  budget_warning: string | null;
  budget_period: 'weekly' | 'monthly' | 'yearly' | null;
  spending: {
    spent: number;
    limit: number;
    remaining: number;
    percentage: number;
  } | null;
}

export interface SetBudgetPayload {
  category_id: number;
  budget_limit: number;
  budget_warning: number;
  budget_period: 'weekly' | 'monthly' | 'yearly';
}

export interface BudgetUserBreakdown {
  category_id:    number;
  category_name:  string;
  category_icon:  string | null;
  category_color: string | null;
  period:         string;
  limit:          number;
  warning:        number;
  total_spent:    number;
  remaining:      number;
  percentage:     number;
  status:         'ok' | 'warning' | 'exceeded';
  users:          { user_id: number; name: string; spent: number }[];
}

export interface UserMonthlySummary {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  month_expenses: string;
  month_income: string;
  month_balance: string;
  top_categories: { name: string; color: string; total: string }[];
}

export const adminApi = {
  getExpenses: async (filters?: ExpenseFilters): Promise<PaginatedResponse<Expense>> => {
    const params = new URLSearchParams();
    if (filters?.category_id) params.append('category_id', String(filters.category_id));
    if (filters?.payment_method) params.append('payment_method', filters.payment_method);
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));

    const response = await apiClient.get<PaginatedResponse<Expense>>(`/admin/expenses?${params.toString()}`);
    return response.data;
  },

  getIncome: async (filters?: AdminIncomeFilters): Promise<PaginatedResponse<Income>> => {
    const params = new URLSearchParams();
    if (filters?.income_type) params.append('income_type', filters.income_type);
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));

    const response = await apiClient.get<PaginatedResponse<Income>>(`/admin/income?${params.toString()}`);
    return response.data;
  },

  getAnalytics: async (): Promise<AdminAnalytics> => {
    const response = await apiClient.get<AdminAnalytics>('/admin/analytics');
    return response.data;
  },

  getUsers: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/admin/users');
    return response.data;
  },

  toggleUser: async (id: number): Promise<User> => {
    const response = await apiClient.patch<User>(`/admin/users/${id}/toggle`);
    return response.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/users/${id}`);
  },

  getBudgets: async (): Promise<AdminBudgetCategory[]> => {
    const response = await apiClient.get<AdminBudgetCategory[]>('/admin/budgets');
    return response.data;
  },

  getBudgetBreakdown: async (month?: string): Promise<BudgetUserBreakdown[]> => {
    const response = await apiClient.get<BudgetUserBreakdown[]>('/admin/budgets/breakdown', { params: { month } });
    return response.data;
  },

  setBudget: async (payload: SetBudgetPayload): Promise<void> => {
    await apiClient.post('/admin/budgets', payload);
  },

  removeBudget: async (categoryId: number): Promise<void> => {
    await apiClient.delete(`/admin/budgets/${categoryId}`);
  },

  getUserMonthlySummary: async (): Promise<UserMonthlySummary[]> => {
    const response = await apiClient.get<UserMonthlySummary[]>('/admin/users/monthly-summary');
    return response.data;
  },

  getUserExpenses: async (userId: number, filters?: ExpenseFilters): Promise<PaginatedResponse<Expense>> => {
    const params = new URLSearchParams();
    params.append('user_id', String(userId));
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);
    if (filters?.category_id) params.append('category_id', String(filters.category_id));
    if (filters?.page) params.append('page', String(filters.page));
    const response = await apiClient.get<PaginatedResponse<Expense>>(`/admin/expenses?${params.toString()}`);
    return response.data;
  },
};
