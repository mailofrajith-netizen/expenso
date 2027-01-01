import { CalendarDays, X } from 'lucide-react';
import { useMemo } from 'react';
import { useMonthCycles } from '../hooks/useMonthCycles';
import { toLocalISO } from '../utils/localDate';

interface DateRangeFilterProps {
  from?: string;
  to?: string;
  onChange: (from: string | undefined, to: string | undefined) => void;
}

type Preset = { key: string; label: string; from: string; to: string; group: 'month' | 'cycle' | 'calendar' };

const CALENDAR_MONTHS = 12;

/**
 * Pick a period to look back at: the current month, any month the family
 * started manually, the last 12 calendar months — or any custom From/To range.
 */
export const DateRangeFilter = ({ from, to, onChange }: DateRangeFilterProps) => {
  const { data } = useMonthCycles();

  const presets = useMemo<Preset[]>(() => {
    const list: Preset[] = [];
    if (data) {
      list.push({ key: 'current', label: `This month (${data.current.label})`, from: data.current.start_date, to: data.current.end_date, group: 'month' });
      data.cycles
        .filter((c) => !c.is_current)
        .forEach((c) => list.push({ key: `cycle-${c.id}`, label: c.label, from: c.start_date, to: c.end_date, group: 'cycle' }));
    }
    const now = new Date();
    for (let i = 0; i < CALENDAR_MONTHS; i++) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end   = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      list.push({
        key:   `cal-${toLocalISO(start)}`,
        label: start.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
        from:  toLocalISO(start),
        to:    toLocalISO(end),
        group: 'calendar',
      });
    }
    return list;
  }, [data]);

  const selected = !from && !to
    ? ''
    : presets.find((p) => p.from === from && p.to === to)?.key ?? 'custom';

  const pick = (key: string) => {
    if (key === '') return onChange(undefined, undefined);
    const p = presets.find((x) => x.key === key);
    if (p) onChange(p.from, p.to);
  };

  const field = 'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  // appearance-none + min-w-0: iPhones otherwise give date inputs a fixed width.
  const dateField = `${field} h-10 w-full min-w-0 appearance-none sm:flex-1`;
  const cycles   = presets.filter((p) => p.group === 'cycle');
  const calendar = presets.filter((p) => p.group === 'calendar');

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative sm:min-w-[260px] sm:flex-1">
        <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <select value={selected} onChange={(e) => pick(e.target.value)} className={`${field} w-full pl-9`} aria-label="Period">
          <option value="">All dates</option>
          {presets.filter((p) => p.group === 'month').map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          {cycles.length > 0 && (
            <optgroup label="Previous months (started)">
              {cycles.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </optgroup>
          )}
          <optgroup label="Calendar months">
            {calendar.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </optgroup>
          {selected === 'custom' && <option value="custom">Custom range</option>}
        </select>
      </div>
      {/* Phones: two equal columns with the label above, so neither date can be pushed off screen */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-500 sm:flex-1 sm:flex-row sm:items-center sm:gap-1.5">
          From
          <input type="date" value={from ?? ''} max={to || undefined} onChange={(e) => onChange(e.target.value || undefined, to)} className={dateField} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-500 sm:flex-1 sm:flex-row sm:items-center sm:gap-1.5">
          To
          <input type="date" value={to ?? ''} min={from || undefined} onChange={(e) => onChange(from, e.target.value || undefined)} className={dateField} />
        </label>
        {(from || to) && (
          <button
            type="button"
            onClick={() => onChange(undefined, undefined)}
            className="col-span-2 flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 sm:w-10"
            title="Clear dates"
            aria-label="Clear dates"
          >
            <X className="h-4 w-4" />
            <span className="sm:hidden">Clear dates</span>
          </button>
        )}
      </div>
    </div>
  );
};
