import { apiClient } from './client';

export const familyMembersApi = {
  getMembers: async () => {
    const res = await apiClient.get('/family/members');
    return res.data;
  },

  addMember: async (data: { name: string; email: string; password: string; password_confirmation: string }) => {
    const res = await apiClient.post('/family/members', data);
    return res.data;
  },

  removeMember: async (id: number) => {
    const res = await apiClient.delete(`/family/members/${id}`);
    return res.data;
  },

  toggleMember: async (id: number) => {
    const res = await apiClient.patch(`/family/members/${id}/toggle`);
    return res.data;
  },

  transferAdmin: async (userId: number) => {
    const res = await apiClient.post('/family/transfer-admin', { user_id: userId });
    return res.data;
  },
};
