import { Bell, BellOff, CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import {
  useCreateEvent,
  useDeleteEvent,
  useMonthEvents,
  useUpdateEvent,
} from '../../hooks/useCalendar';
import type { CalendarEvent } from '../../types';
import {
  notificationPermission,
  requestNotificationPermission,
} from '../../utils/eventNotifications';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Local YYYY-MM-DD. Not toISOString(), which converts to UTC and can shift the day. */
const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const prettyDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/**
 * The days to draw for a month, padded out to whole weeks starting Monday, so
 * the grid is always rectangular.
 */
const buildGrid = (year: number, month: number): (Date | null)[] => {
  const first = new Date(year, month, 1);
  const days  = new Date(year, month + 1, 0).getDate();

  // getDay() is Sunday-based; shift so Monday is 0.
  const lead = (first.getDay() + 6) % 7;

  const cells: (Date | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
};

export const CalendarPage = () => {
  const today    = new Date();
  const todayKey = toKey(today);

  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-based

  const { data: events, isLoading } = useMonthEvents(year, month + 1);

  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editing,      setEditing]      = useState<CalendarEvent | null>(null);
  const [description,  setDescription]  = useState('');
  const [formError,    setFormError]    = useState('');
  const [toDelete,     setToDelete]     = useState<CalendarEvent | null>(null);

  const [permission, setPermission] = useState(notificationPermission());

  // Events of the open month, bucketed by date, so each cell is a lookup.
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events ?? []) {
      const list = map.get(e.event_date) ?? [];
      list.push(e);
      map.set(e.event_date, list);
    }
    return map;
  }, [events]);

  const cells       = useMemo(() => buildGrid(year, month), [year, month]);
  const dayEvents   = selectedDate ? byDate.get(selectedDate) ?? [] : [];
  const monthEvents = events ?? [];

  const stepMonth = (dir: 1 | -1) => {
    const d = new Date(year, month + dir, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const goToday = () => {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const openDay = (key: string) => {
    setSelectedDate(key);
    setEditing(null);
    setDescription('');
    setFormError('');
  };

  const closeDay = () => {
    setSelectedDate(null);
    setEditing(null);
    setDescription('');
    setFormError('');
  };

  const saveEvent = async () => {
    const text = description.trim();
    if (!text || !selectedDate) {
      setFormError('Please write what this event is.');
      return;
    }
    setFormError('');

    try {
      if (editing) {
        await updateEvent.mutateAsync({ id: editing.id, data: { description: text } });
      } else {
        await createEvent.mutateAsync({ event_date: selectedDate, description: text });
      }
      setEditing(null);
      setDescription('');
    } catch {
      setFormError('Could not save this event. Please try again.');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteEvent.mutateAsync(toDelete.id);
      setToDelete(null);
    } catch {
      setFormError('Could not delete this event. Please try again.');
    }
  };

  const askForNotifications = async () => setPermission(await requestNotificationPermission());

  const saving = createEvent.isPending || updateEvent.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Calendar</h1>
          <p className="mt-1 text-sm text-gray-500">
            Pick a day and write what is happening. Expenso reminds you when the day arrives.
          </p>
        </div>
      </div>

      {/* Reminders only work while Expenso is open, so say so rather than let
          someone rely on a notification that will not come. */}
      {permission !== 'granted' && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-start gap-3">
            {permission === 'denied'
              ? <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
              : <Bell className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />}
            <div>
              <p className="text-sm font-medium text-gray-900">
                {permission === 'denied' ? 'Reminders are blocked' : 'Turn on reminders'}
              </p>
              <p className="mt-0.5 text-sm text-gray-500">
                {permission === 'unsupported'
                  ? 'This browser cannot show reminders. Events still appear under the bell at the top.'
                  : permission === 'denied'
                  ? 'Your browser is blocking notifications from this site. You can allow them in the browser’s site settings. Events still appear under the bell at the top.'
                  : 'Allow notifications and Expenso will pop up a reminder on the day of an event, whenever the app is open. They always appear under the bell at the top too.'}
              </p>
            </div>
          </div>
          {permission === 'default' && (
            <button
              type="button"
              onClick={askForNotifications}
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              Allow reminders
            </button>
          )}
        </div>
      )}

      {/* ── month grid ──────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">
              {MONTHS[month]} {year}
            </h2>
            <button
              type="button"
              onClick={goToday}
              className="rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              Today
            </button>
          </div>

          <button
            type="button"
            onClick={() => stepMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((date, i) => {
            if (!date) {
              return <div key={`pad-${i}`} className="min-h-[84px] border-b border-r border-gray-100 bg-gray-50/40" />;
            }

            const key     = toKey(date);
            const dayList = byDate.get(key) ?? [];
            const isToday = key === todayKey;

            return (
              <button
                key={key}
                type="button"
                onClick={() => openDay(key)}
                className={`min-h-[84px] border-b border-r border-gray-100 p-1.5 text-left align-top transition-colors hover:bg-primary-50 ${
                  isToday ? 'bg-primary-50/60' : 'bg-white'
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                    isToday ? 'bg-primary-600 text-white' : 'text-gray-700'
                  }`}
                >
                  {date.getDate()}
                </span>

                <div className="mt-1 space-y-0.5">
                  {dayList.slice(0, 2).map((e) => (
                    <p
                      key={e.id}
                      className="truncate rounded bg-primary-100 px-1 py-0.5 text-[11px] leading-tight text-primary-700"
                      title={e.description}
                    >
                      {e.description}
                    </p>
                  ))}
                  {dayList.length > 2 && (
                    <p className="px-1 text-[10px] text-gray-400">+{dayList.length - 2} more</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── this month's events, listed ─────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Events in {MONTHS[month]}
          </h2>
        </div>

        {isLoading ? (
          <p className="px-5 py-6 text-sm text-gray-400">Loading…</p>
        ) : monthEvents.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-900">Nothing this month</p>
            <p className="mt-1 text-sm text-gray-500">Tap any day above to add an event.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {monthEvents.map((e) => (
              <div key={e.id} className="flex items-start justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm text-gray-900">{e.description}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {prettyDate(e.event_date)}
                    {e.event_date === todayKey && (
                      <span className="ml-2 rounded bg-primary-100 px-1.5 py-0.5 font-medium text-primary-700">
                        Today
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(e.event_date);
                      setEditing(e);
                      setDescription(e.description);
                      setFormError('');
                    }}
                    className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setToDelete(e)}
                    aria-label="Delete event"
                    className="rounded-md border border-gray-200 px-2 py-1 text-gray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── day modal: what is on, and a box to add more ─────────────────── */}
      <Modal
        isOpen={selectedDate !== null}
        onClose={closeDay}
        title={selectedDate ? prettyDate(selectedDate) : ''}
        maxWidth="md"
      >
        <div className="space-y-4">
          {dayEvents.length > 0 && (
            <div className="space-y-2">
              {dayEvents.map((e) => (
                <div key={e.id} className="flex items-start justify-between gap-3 rounded-lg bg-gray-50 p-3">
                  <p className="text-sm text-gray-800">{e.description}</p>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => { setEditing(e); setDescription(e.description); setFormError(''); }}
                      className="text-xs font-medium text-primary-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(e)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label htmlFor="event-description" className="block text-sm font-medium text-gray-700">
              {editing ? 'Edit this event' : 'What is happening?'}
            </label>
            <textarea
              id="event-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              autoFocus
              placeholder="School fees due, anniversary, car service…"
              className="mt-1 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-gray-400">{description.length}/500</p>
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={editing ? () => { setEditing(null); setDescription(''); } : closeDay}
              disabled={saving}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {editing ? 'Cancel edit' : 'Close'}
            </button>
            <button
              type="button"
              onClick={saveEvent}
              disabled={saving || description.trim() === ''}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {!editing && <Plus className="h-4 w-4" />}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add event'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        isLoading={deleteEvent.isPending}
        title="Delete this event?"
        confirmLabel="Delete"
        message={toDelete ? `"${toDelete.description}" on ${prettyDate(toDelete.event_date)} will be removed, and you will not be reminded about it.` : ''}
      />
    </div>
  );
};
