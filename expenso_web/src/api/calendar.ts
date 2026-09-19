import { apiClient } from './client';
import type { CalendarEvent, CalendarEventAlert, CalendarEventFormData } from '../types';

export const calendarApi = {
  /** Events for one month — the grid never draws more than that. */
  listMonth: async (year: number, month: number): Promise<CalendarEvent[]> => {
    const response = await apiClient.get<CalendarEvent[]>(
      `/calendar-events?year=${year}&month=${month}`,
    );
    return response.data;
  },

  /** Events dated today or tomorrow, for the notification bell. */
  alerts: async (): Promise<CalendarEventAlert[]> => {
    const response = await apiClient.get<CalendarEventAlert[]>('/calendar-events/alerts');
    return response.data;
  },

  create: async (data: CalendarEventFormData): Promise<CalendarEvent> => {
    const response = await apiClient.post<CalendarEvent>('/calendar-events', data);
    return response.data;
  },

  update: async (id: number, data: Partial<CalendarEventFormData>): Promise<CalendarEvent> => {
    const response = await apiClient.put<CalendarEvent>(`/calendar-events/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/calendar-events/${id}`);
  },
};
