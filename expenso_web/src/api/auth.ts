import { apiClient } from './client';
import type { AuthResponse, LoginCredentials, RegisterFamilyCredentials, User } from '../types';

/** Act as a saved account instead of the active one. */
const as = (token?: string) => (token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', {
      ...credentials,
      device_name: 'web',
    });
    return response.data;
  },

  registerFamily: async (credentials: RegisterFamilyCredentials): Promise<{ email_verified?: boolean } | null> => {
    const res = await apiClient.post('/auth/register-family', { ...credentials, device_name: 'web' });
    return res.data ?? null;
  },

  resendVerification: async (email: string): Promise<void> => {
    await apiClient.post('/auth/resend-verification', { email });
  },

  forgotPassword: async (email: string): Promise<void> => {
    await apiClient.post('/auth/forgot-password', { email });
  },

  resetPassword: async (token: string, email: string, password: string, password_confirmation: string): Promise<void> => {
    await apiClient.post('/auth/reset-password', { token, email, password, password_confirmation });
  },

  logout: async (token?: string): Promise<void> => {
    await apiClient.post('/auth/logout', undefined, as(token));
  },

  me: async (token?: string): Promise<User> => {
    const response = await apiClient.get<User>('/auth/me', as(token));
    return response.data;
  },
};
