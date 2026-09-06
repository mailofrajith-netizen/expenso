import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { familyMembersApi } from '../api/familyMembers';
import type { FamilyMember } from '../types';

export const useFamilyMembers = () =>
  useQuery({
    queryKey: ['family-members'],
    queryFn:  async () => {
      const data = await familyMembersApi.getMembers();
      return data as FamilyMember[];
    },
  });

export const useAddFamilyMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: familyMembersApi.addMember,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['family-members'] }),
  });
};

export const useRemoveFamilyMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: familyMembersApi.removeMember,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['family-members'] }),
  });
};

export const useToggleFamilyMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: familyMembersApi.toggleMember,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['family-members'] }),
  });
};

export const useTransferAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: familyMembersApi.transferAdmin,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['family-members'] }),
  });
};
