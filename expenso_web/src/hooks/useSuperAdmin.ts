import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { superAdminApi } from '../api/superAdmin';

export const useSuperAdminFamilies = (params?: { status?: string; search?: string; page?: number }) =>
  useQuery({
    queryKey: ['sa-families', params],
    queryFn:  () => superAdminApi.getFamilies(params),
  });

export const useSuperAdminFamily = (id: number) =>
  useQuery({
    queryKey: ['sa-family', id],
    queryFn:  () => superAdminApi.getFamily(id),
    enabled:  !!id,
  });

export const useApproveFamily = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: superAdminApi.approveFamily,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['sa-families'] }),
  });
};

export const useRejectFamily = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => superAdminApi.rejectFamily(id, reason),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['sa-families'] }),
  });
};

export const useSuperAdminUsers = (params?: Record<string, unknown>) =>
  useQuery({
    queryKey: ['sa-users', params],
    queryFn:  () => superAdminApi.getUsers(params),
  });

export const useToggleSuperAdminUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: superAdminApi.toggleUser,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['sa-users'] }),
  });
};

export const useSuperAdminAnalytics = () =>
  useQuery({
    queryKey: ['sa-analytics'],
    queryFn:  superAdminApi.getAnalytics,
  });
