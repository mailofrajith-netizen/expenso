import { CalendarRange, PlayCircle, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useMonthCycles, useStartMonth, useUndoMonthStart } from '../hooks/useMonthCycles';
import { getErrorMessage, getValidationErrors } from '../lib/api';

const errorText = (e: unknown) => Object.values(getValidationErrors(e))[0]?.[0] ?? getErrorMessage(e);
import { formatDate } from '../utils/dateFormat';
import { addDaysISO, daysBetween, localTodayISO, monthEndISO } from '../utils/localDate';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

/**
 * The family's current financial month, shown at the top of both dashboards.
 *
 * The family admin can start a new month here (e.g. on salary day). Every
 * "this month" figure in the app then runs from that day until the next start.
 */
export const MonthCycleBar = () => {
  // Only the family admin, and only in the Admin view.
  const { isAdmin: canManage } = useAuth();

  const { data } = useMonthCycles();
  const startMonth = useStartMonth();
  const undoStart  = useUndoMonthStart();

  const [startOpen, setStartOpen] = useState(false);
  const [undoOpen, setUndoOpen]   = useState(false);
  const [startDate, setStartDate] = useState(localTodayISO());
  const [endDate, setEndDate]     = useState(monthEndISO(localTodayISO()));

  // Moving the start suggests a full month again.
  const pickStart = (d: string) => {
    setStartDate(d);
    if (d) setEndDate([monthEndISO(d), localTodayISO()].sort()[1]); // it cannot already be over
  };

  if (!data) return null;

  const { current, cycles } = data;
  const today     = localTodayISO();
  const totalDays = daysBetween(current.start_date, current.end_date) + 1;
  const dayNo     = Math.min(totalDays, Math.max(1, daysBetween(current.start_date, today) + 1));
  const pct       = Math.round((dayNo / totalDays) * 100);
  const latest    = cycles.find((c) => c.is_current);

  // A new month must start after the current one began, and not in the future.
  const minStart = current.is_custom ? addDaysISO(current.start_date, 1) : undefined;

  const openStart = () => {
    pickStart(today);
    startMonth.reset();
    setStartOpen(true);
  };

  const submitStart = () =>
    startMonth.mutate({ start_date: startDate, end_date: endDate }, { onSuccess: () => setStartOpen(false) });

  return (
    <>
      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <CalendarRange className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">Current month</p>
              <p className="truncate text-lg font-semibold tracking-tight text-gray-900">{current.label}</p>
              <p className="text-xs text-gray-500">
                {current.is_custom
                  ? `Day ${dayNo} of ${totalDays}${latest?.started_by ? ` · started by ${latest.started_by}` : ''}`
                  : 'Calendar month — no month has been started manually yet'}
              </p>
            </div>
          </div>

          {canManage && (
            <div className="flex shrink-0 items-center gap-2">
              {current.is_custom && (
                <button
                  onClick={() => { undoStart.reset(); setUndoOpen(true); }}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
                  title="Undo the last month start"
                >
                  <Undo2 className="h-4 w-4" />
                  Undo
                </button>
              )}
              <button
                onClick={openStart}
                className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow hover:bg-primary-700 transition-colors"
              >
                <PlayCircle className="h-4 w-4" />
                Start new month
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-primary-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <Modal isOpen={startOpen} onClose={() => setStartOpen(false)} title="Start a new month">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            From this date, the dashboard, budgets, monthly balance and savings will count a new month for the
            whole family. If the next month has not been started by the end date, this one keeps running.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="month-start" className="mb-1.5 block text-sm font-medium text-gray-700">Start date</label>
            <input
              id="month-start"
              type="date"
              value={startDate}
              min={minStart}
              max={today}
              onChange={(e) => pickStart(e.target.value)}
              className="input"
            />
            {current.is_custom && (
              <p className="mt-1 text-xs text-gray-500">
                The current month started on {formatDate(current.start_date)}; the new one must start after that.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="month-end" className="mb-1.5 block text-sm font-medium text-gray-700">End date</label>
            <input
              id="month-end"
              type="date"
              value={endDate}
              min={today}
              onChange={(e) => setEndDate(e.target.value)}
              className="input"
            />
            {startDate && endDate >= startDate && (
              <p className="mt-1 text-xs text-gray-500">{daysBetween(startDate, endDate) + 1} days</p>
            )}
          </div>
          </div>
          {startMonth.isError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorText(startMonth.error)}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setStartOpen(false)} className="btn-outline">Cancel</button>
            <button onClick={submitStart} disabled={!startDate || !endDate || endDate < startDate || startMonth.isPending} className="btn-primary">
              {startMonth.isPending ? 'Starting…' : 'Start month'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={undoOpen}
        onClose={() => setUndoOpen(false)}
        onConfirm={() => undoStart.mutate(undefined, { onSuccess: () => setUndoOpen(false) })}
        title="Undo month start?"
        message={
          undoStart.isError
            ? errorText(undoStart.error)
            : `This removes the month started on ${formatDate(current.start_date)}. The previous month becomes current again. No income or expenses are deleted.`
        }
        confirmLabel="Undo start"
        isLoading={undoStart.isPending}
        variant="warning"
      />
    </>
  );
};
