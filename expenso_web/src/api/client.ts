import axios from 'axios';
import { forgetAccountByToken } from '../lib/savedAccounts';

const TOKEN_KEY = 'expenso_token';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1',
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  // A call may carry its own token (checking or signing out a saved account).
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    // Don't unwrap blob responses (file exports)
    if (response.config.responseType === 'blob') {
      return response;
    }
    // Unwrap standard {success, message, data, meta?} envelope
    if (response.data && typeof response.data === 'object' && 'success' in response.data) {
      const { data, meta } = response.data;
      if (meta?.pagination) {
        response.data = {
          data,
          current_page: meta.pagination.current_page,
          last_page: meta.pagination.last_page,
          per_page: meta.pagination.per_page,
          total: meta.pagination.total,
        };
      } else {
        response.data = data;
      }
    }
    return response;
  },
  (error) => {
    const url = error.config?.url ?? '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
    const token = localStorage.getItem(TOKEN_KEY);
    // Only the active session's own 401 signs the user out, not a saved account's.
    const isActiveSession = !!token && error.config?.headers?.Authorization === `Bearer ${token}`;
    if (error.response?.status === 401 && !isAuthEndpoint && isActiveSession) {
      forgetAccountByToken(token);
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const TOKEN_STORAGE_KEY = TOKEN_KEY;

export const setToken = (token: string) => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};
