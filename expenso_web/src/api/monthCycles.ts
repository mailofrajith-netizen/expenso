import { apiClient } from './client';

export interface MonthCycle {
  id:          number;
  start_date:  string;
  end_date:    string;
  label:       string;
  is_current:  boolean;
  started_by:  string | null;
}

export interface MonthCycleState {
  /** The family's current month — a started cycle, or the calendar month if none. */
  current: {
    start_date: string;
    end_date:   string;
    label:      string;
    is_custom:  boolean;
  };
  /** Every month the admin has started, newest first. */
  cycles: MonthCycle[];
}

export const monthCycleApi = {
  get: async (): Promise<MonthCycleState> => {
    const r = await apiClient.get<MonthCycleState>('/month-cycles');
    return r.data;
  },
  start: async (startDate: string): Promise<MonthCycleState> => {
    const r = await apiClient.post<MonthCycleState>('/admin/month-cycles', { start_date: startDate });
    return r.data;
  },
  undoLatest: async (): Promise<MonthCycleState> => {
    const r = await apiClient.delete<MonthCycleState>('/admin/month-cycles/latest');
    return r.data;
  },
};
