import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { savingCategoriesApi } from '../api/savingCategories';

export const useSavingCategories = (params?: { is_active?: boolean }) =>
  useQuery({
    queryKey: ['saving-categories', params],
    queryFn:  () => savingCategoriesApi.list(params),
  });

export const useCreateSavingCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingCategoriesApi.create,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['saving-categories'] }),
  });
};

export const useUpdateSavingCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { name?: string; icon?: string; color?: string } }) =>
      savingCategoriesApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saving-categories'] }),
  });
};

export const useDeleteSavingCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingCategoriesApi.delete,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['saving-categories'] }),
  });
};

export const useToggleSavingCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingCategoriesApi.toggle,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['saving-categories'] }),
  });
};
