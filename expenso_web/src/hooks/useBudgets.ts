import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { budgetApi } from '../api/budget';
import type { BudgetFormData } from '../types';

export const useUserBudgets = (month?: string) => {
  return useQuery({
    queryKey: ['budgets', month ?? 'current'],
    queryFn: () => budgetApi.list(month),
  });
};

export const useBudgetSummary = () => {
  return useQuery({
    queryKey: ['budgets-summary'],
    queryFn: budgetApi.summary,
  });
};

export const useAdminBudgets = () => {
  return useQuery({
    queryKey: ['admin-budgets'],
    queryFn: budgetApi.adminList,
  });
};

export const useSaveAdminBudget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BudgetFormData) => budgetApi.adminSave(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-budget-breakdown'] });
      queryClient.invalidateQueries({ queryKey: ['admin-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgets-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useRemoveAdminBudget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: number) => budgetApi.adminRemove(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-budget-breakdown'] });
      queryClient.invalidateQueries({ queryKey: ['admin-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgets-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};
