import axios from 'axios';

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
  if (token) {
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
    const hasToken = !!localStorage.getItem(TOKEN_KEY);
    if (error.response?.status === 401 && !isAuthEndpoint && hasToken) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const setToken = (token: string) => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};
