import { apiClient } from './client';
import type { ReportData, ReportFilters } from '../types';

const buildParams = (filters: ReportFilters): URLSearchParams => {
  const params = new URLSearchParams();
  if (filters.period && filters.period !== 'custom') params.append('period', filters.period);
  if (filters.date_from) params.append('date_from', filters.date_from);
  if (filters.date_to) params.append('date_to', filters.date_to);
  if (filters.category_id) params.append('category_id', String(filters.category_id));
  return params;
};

export const reportsApi = {
  get: async (filters: ReportFilters): Promise<ReportData> => {
    const params = buildParams(filters);
    const response = await apiClient.get<ReportData>(`/reports?${params.toString()}`);
    return response.data;
  },

  exportPdf: async (filters: ReportFilters): Promise<Blob> => {
    const params = buildParams(filters);
    params.append('format', 'pdf');
    const response = await apiClient.get(`/reports/export?${params.toString()}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  exportExcel: async (filters: ReportFilters): Promise<Blob> => {
    const params = buildParams(filters);
    params.append('format', 'excel');
    const response = await apiClient.get(`/reports/export?${params.toString()}`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
