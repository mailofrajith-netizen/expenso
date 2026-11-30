import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { incomeApi } from '../api/income';
import type { IncomeFilters, IncomeFormData } from '../types';

export const useIncomes = (filters?: IncomeFilters, enabled = true) =>
  useQuery({ queryKey: ['incomes', filters], queryFn: () => incomeApi.list(filters), enabled });

export const useIncome = (id: number) =>
  useQuery({ queryKey: ['income', id], queryFn: () => incomeApi.get(id), enabled: id > 0 });

export const useCreateIncome = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: IncomeFormData) => incomeApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incomes'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useUpdateIncome = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<IncomeFormData> }) =>
      incomeApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incomes'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useDeleteIncome = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => incomeApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incomes'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};
