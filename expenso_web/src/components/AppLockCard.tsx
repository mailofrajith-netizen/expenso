import { Fingerprint } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { enableLock, isLockOn, isLockSupported, removeLock, unlock } from '../lib/appLock';

/** Profile setting: lock Expenso with this device's fingerprint or PIN. */
export const AppLockCard = () => {
  const { user } = useAuth();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [on, setOn]       = useState(isLockOn);
  const [busy, setBusy]   = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { void isLockSupported().then(setSupported); }, []);

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      if (on) {
        await unlock(); // only the phone's owner may turn it off
        removeLock();
      } else {
        await enableLock(user?.email ?? 'Expenso');
      }
      setOn(isLockOn());
    } catch {
      setError('Not confirmed, so nothing was changed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <Fingerprint className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-gray-900">App lock</h3>
          <p className="mt-1 text-sm text-gray-500">
            {supported === false
              ? 'This device has no fingerprint, face or screen PIN set up for the browser to use.'
              : 'Ask for your fingerprint, face or screen PIN when Expenso opens, or after a minute in the background. Applies to this device only.'}
          </p>
          {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
          {(supported || on) && (
            <button
              type="button"
              onClick={toggle}
              disabled={busy}
              className={`mt-4 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                on ? 'border border-gray-200 text-gray-700 hover:bg-gray-50' : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {busy ? 'Waiting...' : on ? 'Turn off app lock' : 'Turn on app lock'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
