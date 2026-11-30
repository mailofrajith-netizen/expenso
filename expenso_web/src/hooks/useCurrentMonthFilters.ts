import { useEffect, useState } from 'react';
import { useMonthCycles } from './useMonthCycles';

/**
 * Filter state for the Expenses / Income lists, opening on the family's
 * current month (its started cycle, or the calendar month). `ready` stays false
 * until that range is known, so the list never flashes every record first.
 * If the month can't be loaded, the list falls back to all dates.
 */
export const useCurrentMonthFilters = <T extends { date_from?: string; date_to?: string }>(base: T) => {
  const { data, isError } = useMonthCycles();
  const [filters, setFilters] = useState<T>(base);
  const [ready, setReady]     = useState(false);

  useEffect(() => {
    if (ready) return;
    if (data) {
      setFilters((prev) => ({ ...prev, date_from: data.current.start_date, date_to: data.current.end_date }));
      setReady(true);
    } else if (isError) {
      setReady(true);
    }
  }, [data, isError, ready]);

  return [filters, setFilters, ready] as const;
};
