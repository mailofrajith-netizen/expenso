/** YYYY-MM-DD for a Date in the browser's own timezone (not UTC, unlike toISOString). */
export const toLocalISO = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const localTodayISO = (): string => toLocalISO(new Date());

/** Parse YYYY-MM-DD as a local date (new Date('YYYY-MM-DD') would be UTC). */
export const parseLocalISO = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDaysISO = (s: string, days: number): string => {
  const d = parseLocalISO(s);
  d.setDate(d.getDate() + days);
  return toLocalISO(d);
};

/** The last day of a month that starts on s: one month later, minus a day. */
export const monthEndISO = (s: string): string => {
  const d = parseLocalISO(s);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return addDaysISO(toLocalISO(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), lastDay))), -1);
};

/** Whole days from a to b (b − a). */
export const daysBetween = (a: string, b: string): number =>
  Math.round((parseLocalISO(b).getTime() - parseLocalISO(a).getTime()) / 86_400_000);
