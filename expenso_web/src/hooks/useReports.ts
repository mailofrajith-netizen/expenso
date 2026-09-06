import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../api/reports';
import type { ReportFilters } from '../types';

export const useReports = (filters: ReportFilters) => {
  const hasDateRange = !!(filters.date_from && filters.date_to);
  const hasPeriod = !!(filters.period && filters.period !== 'custom');

  return useQuery({
    queryKey: ['reports', filters],
    queryFn: () => reportsApi.get(filters),
    enabled: hasPeriod || hasDateRange,
  });
};

export const downloadFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
