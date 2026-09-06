import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { debtsApi } from '../api/debts';
import type { DebtFormData } from '../types';

export const useDebts = (isActive?: boolean) =>
  useQuery({
    queryKey: ['debts', { isActive }],
    queryFn: () => debtsApi.list(isActive),
  });

export const useDebt = (id: number) =>
  useQuery({
    queryKey: ['debt', id],
    queryFn: () => debtsApi.get(id),
    enabled: id > 0,
  });

export const useCreateDebt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: DebtFormData) => debtsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useUpdateDebt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<DebtFormData> }) =>
      debtsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useDeleteDebt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => debtsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const usePayEmi = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => debtsApi.payEmi(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useEmiAlerts = () =>
  useQuery({
    queryKey: ['emi-alerts'],
    queryFn: debtsApi.getEmiAlerts,
    refetchInterval: 60_000,
  });

export const useRecordEmiPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => debtsApi.recordEmiPayment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['emi-alerts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['expenses'] });
    },
  });
};
