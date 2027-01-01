import { Fingerprint, Lock } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { isLockOn, isUnlocked, markLocked, unlock } from '../lib/appLock';

/** Time in the background before the lock comes back. */
const RELOCK_MS = 60_000;

/** Covers the app until the phone's fingerprint/PIN is given (when the lock is on). */
export const AppLockGate = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const [locked, setLocked] = useState(() => isLockOn() && !isUnlocked());
  const [failed, setFailed] = useState(false);
  const [busy, setBusy]     = useState(false);
  // On a cold start nothing is rendered (or loaded) behind the lock. When it
  // returns later the page stays mounted, so a half-filled form survives.
  const opened   = useRef(!locked);
  const hiddenAt = useRef<number | null>(null);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now();
      } else if (isLockOn() && hiddenAt.current !== null && Date.now() - hiddenAt.current > RELOCK_MS) {
        markLocked();
        setFailed(false);
        setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const tryUnlock = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    try {
      await unlock();
      opened.current = true;
      setLocked(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, []);

  const show = locked && !!user;

  return (
    <>
      {/* Always the same wrapper, so locking never remounts the page */}
      {(!show || opened.current) && (
        <div className="contents" ref={(el) => { el?.toggleAttribute('inert', show); }}>{children}</div>
      )}
      {show && <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-title"
        className="fixed inset-0 z-[200] flex flex-col items-center justify-center px-6 text-center text-white"
        style={{ background: 'var(--sidebar-color)' }}
      >
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/20">
          <Lock className="h-9 w-9" />
        </div>
        <h1 id="lock-title" className="text-2xl font-bold">Expenso is locked</h1>
        <p className="mt-2 max-w-xs text-sm text-white/70">
          {failed ? 'That did not work. Try again, or log out and sign in with your password.' : "Use this phone's fingerprint, face or screen PIN."}
        </p>
        <button
          type="button"
          onClick={tryUnlock}
          disabled={busy}
          autoFocus
          className="mt-8 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-semibold text-primary-900 disabled:opacity-60"
        >
          <Fingerprint className="h-5 w-5" />
          {busy ? 'Waiting...' : 'Unlock'}
        </button>
        <button type="button" onClick={() => { void logout().then(() => window.location.assign('/login')); }} className="mt-4 p-2 text-sm text-white/70 underline hover:text-white">
          Log out
        </button>
      </div>}
    </>
  );
};
