import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calendarApi } from '../api/calendar';
import type { CalendarEventFormData } from '../types';

export const useMonthEvents = (year: number, month: number) =>
  useQuery({
    queryKey: ['calendar-events', year, month],
    queryFn:  () => calendarApi.listMonth(year, month),
  });

/**
 * Events due today or tomorrow.
 *
 * Refetched every 15 minutes and whenever the window regains focus, so a
 * reminder still surfaces in a tab that has been left open since yesterday —
 * without a service worker there is nothing to wake the app otherwise.
 */
export const useEventAlerts = () =>
  useQuery({
    queryKey:            ['calendar-event-alerts'],
    queryFn:             calendarApi.alerts,
    refetchInterval:     15 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

const invalidateCalendar = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['calendar-events'] });
  void qc.invalidateQueries({ queryKey: ['calendar-event-alerts'] });
};

export const useCreateEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CalendarEventFormData) => calendarApi.create(data),
    onSuccess:  () => invalidateCalendar(qc),
  });
};

export const useUpdateEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CalendarEventFormData> }) =>
      calendarApi.update(id, data),
    onSuccess:  () => invalidateCalendar(qc),
  });
};

export const useDeleteEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => calendarApi.delete(id),
    onSuccess:  () => invalidateCalendar(qc),
  });
};
