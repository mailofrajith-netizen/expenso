import { BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';
import { pushApi } from '../api/push';
import { getErrorMessage } from '../lib/api';
import {
  disableReminders,
  enableReminders,
  getReminderStatus,
  type ReminderStatus,
} from '../lib/pushReminders';

const STATUS_TEXT: Record<ReminderStatus, string> = {
  on:              'On for this device. You will be reminded at 9:00 AM and 10:00 PM.',
  off:             'Off for this device.',
  denied:          'Notifications are blocked for Expenso in this browser. Allow them in the browser or phone settings, then turn reminders on here.',
  unsupported:     "This browser can't receive reminders. Use Chrome on Android, or install Expenso to your phone's home screen.",
  'needs-install': 'On iPhone, reminders only work in the installed app: tap Share ▸ Add to Home Screen, then open Expenso from there.',
};

/** Profile-page control for this device's 9 AM / 10 PM expense reminders. */
export const ReminderSettingsCard = () => {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => { void getReminderStatus().then(setStatus); }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error && !('response' in err) ? err.message : getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const turnOn  = () => run(async () => setStatus(await enableReminders()));
  const turnOff = () => run(async () => { await disableReminders(); setStatus(await getReminderStatus()); });
  const test    = () => run(async () => {
    await pushApi.test();
    setMessage({ kind: 'ok', text: 'Test reminder sent. It should appear on this device in a few seconds.' });
  });

  if (!status) return null;

  return (
    <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-gray-900">Expense reminders</h3>
          <p className="mt-1 text-sm text-gray-500">{STATUS_TEXT[status]}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {status === 'on' ? (
              <>
                <button
                  type="button"
                  onClick={test}
                  disabled={busy}
                  className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                >
                  Send a test reminder
                </button>
                <button
                  type="button"
                  onClick={turnOff}
                  disabled={busy}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                >
                  Turn off
                </button>
              </>
            ) : (status === 'off' || status === 'denied') && (
              <button
                type="button"
                onClick={turnOn}
                disabled={busy}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
              >
                {busy ? 'Turning on...' : 'Turn on reminders'}
              </button>
            )}
          </div>

          {message && (
            <p className={`mt-3 text-sm ${message.kind === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
              {message.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
