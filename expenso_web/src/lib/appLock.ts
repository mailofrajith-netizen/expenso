/**
 * Optional app lock: the phone's own fingerprint, face or screen PIN, through a
 * WebAuthn credential that never leaves this device.
 *
 * It stops someone holding an unlocked phone from opening Expenso. It is a
 * screen lock, not a second login: the API still trusts the account's token.
 */
const KEY      = 'expenso_app_lock';       // credential id; present = lock on
const UNLOCKED = 'expenso_app_unlocked';   // per session, so a reload does not ask again

const read = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };

const toB64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = () => crypto.getRandomValues(new Uint8Array(32));

export const isLockOn = (): boolean => read(localStorage, KEY) !== null;
export const isUnlocked = (): boolean => read(sessionStorage, UNLOCKED) === '1';
export const markUnlocked = (): void => { try { sessionStorage.setItem(UNLOCKED, '1'); } catch { /* ignore */ } };
export const markLocked = (): void => { try { sessionStorage.removeItem(UNLOCKED); } catch { /* ignore */ } };

export const isLockSupported = async (): Promise<boolean> => {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
};

/** Turn the lock on. Rejects if the person cancels the fingerprint prompt. */
export const enableLock = async (name: string): Promise<void> => {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: random(),
      rp: { name: 'Expenso' },
      user: { id: random(), name, displayName: name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('No credential');
  localStorage.setItem(KEY, toB64(cred.rawId));
  markUnlocked();
};

/** Ask for the fingerprint/PIN. Rejects if it fails or is cancelled. */
export const unlock = async (): Promise<void> => {
  const id = read(localStorage, KEY);
  if (id) {
    const ok = await navigator.credentials.get({
      publicKey: {
        challenge: random(),
        allowCredentials: [{ type: 'public-key', id: fromB64(id), transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    if (!ok) throw new Error('Not verified');
  }
  markUnlocked();
};

export const removeLock = (): void => {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
};
