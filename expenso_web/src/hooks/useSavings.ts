import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { savingsApi } from '../api/savings';
import type { LumpsumFormData, SavingFilters, SavingFormData } from '../types';

export const useSavings = (filters?: SavingFilters) =>
  useQuery({ queryKey: ['savings', filters], queryFn: () => savingsApi.list(filters) });

export const useSaving = (id: number) =>
  useQuery({ queryKey: ['saving', id], queryFn: () => savingsApi.get(id), enabled: id > 0 });

export const useCreateSaving = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: SavingFormData) => savingsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useUpdateSaving = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<SavingFormData> }) =>
      savingsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useDeleteSaving = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => savingsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useLumpsumSavings = () =>
  useQuery({
    queryKey: ['savings', { is_lumpsum: true }],
    queryFn: () => savingsApi.list({ is_lumpsum: true, page: 1 }),
  });

export const useCreateLumpsum = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: LumpsumFormData) => savingsApi.createLumpsum(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
    },
  });
};

export const useUpdateLumpsum = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<LumpsumFormData> }) =>
      savingsApi.updateLumpsum(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
    },
  });
};

export const useDeleteLumpsum = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => savingsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] });
    },
  });
};
