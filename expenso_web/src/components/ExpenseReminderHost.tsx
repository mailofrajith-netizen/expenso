import { BellRing, PlusCircle, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  clearReminderNotifications,
  takePendingReminder,
  dismissPrompt,
  enableReminders,
  getReminderStatus,
  isPromptDismissed,
  syncReminders,
  type ReminderStatus,
} from '../lib/pushReminders';

type Slot = 'morning' | 'night';

const COPY: Record<Slot, { greeting: string; title: string; body: string }> = {
  morning: {
    greeting: 'Good morning',
    title: 'Any expenses to add?',
    body: "Add anything from yesterday you haven't entered yet, so your family's numbers stay accurate.",
  },
  night: {
    greeting: 'Good evening',
    title: "Time to log today's expenses",
    body: 'Before you call it a day, add what you spent today. It only takes a minute.',
  },
};

const asSlot = (v: unknown): Slot => (v === 'morning' ? 'morning' : 'night');

/**
 * Everything the 9 AM / 10 PM expense reminder needs in the app:
 *  - the full-screen reminder, opened by a push (app open) or a notification tap
 *  - a one-time prompt to turn reminders on for this device
 *  - silent re-registration of the device on app start
 */
export const ExpenseReminderHost = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [slot, setSlot] = useState<Slot | null>(null);
  const [promptStatus, setPromptStatus] = useState<ReminderStatus | null>(null);
  const [enabling, setEnabling] = useState(false);
  const synced = useRef<number | null>(null);

  const eligible = !!user && user.role !== 'super_admin';

  const enterExpenses = useCallback(() => {
    setSlot(null);
    void clearReminderNotifications();
    navigate('/expenses/new');
  }, [navigate]);

  // Messages from the service worker (push arrived / notification tapped).
  useEffect(() => {
    if (!eligible || !('serviceWorker' in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; slot?: string } | null;
      if (d?.type === 'expense-reminder' || d?.type === 'expense-reminder-open') setSlot(asSlot(d.slot));
      if (d?.type === 'expense-reminder-enter') enterExpenses();
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [eligible, enterExpenses]);

  // App opened (or brought back) from its icon while the reminder is still in the
  // tray: show it full-screen, once.
  useEffect(() => {
    if (!eligible) return;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      void takePendingReminder().then((s) => { if (s) setSlot(asSlot(s)); });
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [eligible]);

  // App opened from a notification tap: /dashboard?reminder=night
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const r = params.get('reminder');
    // Wait for the session to load before deciding (user is null until then).
    if (!r || isLoading) return;
    if (eligible) setSlot(asSlot(r));
    params.delete('reminder');
    const qs = params.toString();
    navigate({ pathname: location.pathname, search: qs ? `?${qs}` : '' }, { replace: true });
  }, [location.search, location.pathname, eligible, isLoading, navigate]);

  // Once per login: keep this device registered, and decide whether to prompt.
  useEffect(() => {
    if (!eligible || synced.current === user!.id) return;
    synced.current = user!.id;
    void syncReminders();
    if (isPromptDismissed()) return;
    const t = setTimeout(() => {
      void getReminderStatus().then((s) => {
        if (s === 'off' || s === 'needs-install') setPromptStatus(s);
      });
    }, 2500);
    return () => clearTimeout(t);
  }, [eligible, user]);

  // Lock page scroll behind the full-screen reminder.
  useEffect(() => {
    if (!slot) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [slot]);

  if (!eligible) return null;

  const closePrompt = () => { dismissPrompt(); setPromptStatus(null); };

  const turnOn = async () => {
    setEnabling(true);
    try {
      const s = await enableReminders();
      if (s === 'on' || s === 'denied') closePrompt();
      else setPromptStatus(s === 'needs-install' ? s : null);
    } catch {
      closePrompt();
    } finally {
      setEnabling(false);
    }
  };

  const firstName = user!.name.split(' ')[0];

  return (
    <>
      {slot && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="reminder-title"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white"
          style={{ background: 'var(--sidebar-color)' }}
        >
          <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-white/5" />

          <div className="relative flex max-w-md flex-col items-center">
            <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/20 animate-pulse">
              <BellRing className="h-12 w-12" />
            </div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-white/60">
              {COPY[slot].greeting}, {firstName}
            </p>
            <h1 id="reminder-title" className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">
              {COPY[slot].title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/75">{COPY[slot].body}</p>

            <button
              type="button"
              autoFocus
              onClick={enterExpenses}
              className="mt-10 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-semibold text-primary-900 shadow-premium-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <PlusCircle className="h-5 w-5" />
              Add expense
            </button>
          </div>
        </div>
      )}

      {promptStatus && !slot && (
        <div className="fixed inset-x-4 bottom-4 z-[90] rounded-2xl border border-gray-200 bg-white p-4 shadow-premium-lg sm:left-auto sm:right-6 sm:bottom-6 sm:w-96">
          <button
            type="button"
            onClick={closePrompt}
            aria-label="Not now"
            className="absolute right-3 top-3 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex gap-3 pr-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Never forget an expense</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                {promptStatus === 'needs-install'
                  ? 'To get reminders at 9 AM and 10 PM on this iPhone, tap Share ▸ Add to Home Screen, then open Expenso from there.'
                  : 'Get a reminder on this device at 9 AM and 10 PM to enter your pending expenses.'}
              </p>
              {promptStatus === 'off' && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={turnOn}
                    disabled={enabling}
                    className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                  >
                    {enabling ? 'Turning on...' : 'Turn on reminders'}
                  </button>
                  <button
                    type="button"
                    onClick={closePrompt}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
                  >
                    Not now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
