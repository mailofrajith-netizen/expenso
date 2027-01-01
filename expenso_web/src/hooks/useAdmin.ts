import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin';
import type { SetBudgetPayload } from '../api/admin';
import type { AdminIncomeFilters, ExpenseFilters } from '../types';

export const useAdminExpenses = (filters?: ExpenseFilters, enabled = true) => {
  return useQuery({
    queryKey: ['admin-expenses', filters],
    queryFn: () => adminApi.getExpenses(filters),
    enabled,
  });
};

export const useAdminIncome = (filters?: AdminIncomeFilters, enabled = true) => {
  return useQuery({
    queryKey: ['admin-income', filters],
    queryFn: () => adminApi.getIncome(filters),
    enabled,
  });
};

export const useAdminAnalytics = () => {
  return useQuery({
    queryKey: ['admin-analytics'],
    queryFn: adminApi.getAnalytics,
  });
};

export const useAdminUsers = () => {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: adminApi.getUsers,
  });
};

export const useToggleUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminApi.toggleUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
  });
};

export const useAdminBudgets = () => {
  return useQuery({
    queryKey: ['admin-budgets'],
    queryFn: adminApi.getBudgets,
  });
};

export const useAdminBudgetBreakdown = (month?: string) => {
  return useQuery({
    queryKey: ['admin-budget-breakdown', month ?? 'current'],
    queryFn: () => adminApi.getBudgetBreakdown(month),
  });
};

export const useSetAdminBudget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SetBudgetPayload) => adminApi.setBudget(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useRemoveAdminBudget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: number) => adminApi.removeBudget(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useUserMonthlySummary = () => {
  return useQuery({
    queryKey: ['admin-user-monthly-summary'],
    queryFn: adminApi.getUserMonthlySummary,
  });
};

export const useUserExpenses = (userId: number | null, filters?: ExpenseFilters) => {
  return useQuery({
    queryKey: ['admin-user-expenses', userId, filters],
    queryFn: () => adminApi.getUserExpenses(userId!, filters),
    enabled: !!userId,
  });
};
