import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMonthCycles } from '../hooks/useMonthCycles';

interface BudgetMonthPickerProps {
  /** Start date of the month shown; undefined is the current month. */
  value?: string;
  onChange: (month: string | undefined) => void;
}

/** Step or jump between the current month and every earlier one. */
export const BudgetMonthPicker = ({ value, onChange }: BudgetMonthPickerProps) => {
  const { data } = useMonthCycles();
  const months = data?.months ?? [];
  if (months.length === 0) return null;

  const index = Math.max(0, months.findIndex((m) => (value ? m.start_date === value : m.is_current)));
  const go = (i: number) => onChange(months[i].is_current ? undefined : months[i].start_date);
  const arrow = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <div className="flex w-full items-center gap-1 rounded-xl bg-white p-1 shadow-sm sm:w-auto">
      <button type="button" className={arrow} onClick={() => go(index + 1)} disabled={index >= months.length - 1} aria-label="Previous month">
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div className="relative min-w-0 flex-1">
        <CalendarRange className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-600" />
        <select
          value={months[index].start_date}
          onChange={(e) => go(months.findIndex((m) => m.start_date === e.target.value))}
          aria-label="Budget month"
          className="h-10 w-full cursor-pointer truncate rounded-lg bg-transparent pl-8 pr-2 text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-primary-100"
        >
          {months.map((m) => (
            <option key={m.start_date} value={m.start_date}>{m.label}{m.is_current ? ' (current)' : ''}</option>
          ))}
        </select>
      </div>
      <button type="button" className={arrow} onClick={() => go(index - 1)} disabled={index <= 0} aria-label="Next month">
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
};
