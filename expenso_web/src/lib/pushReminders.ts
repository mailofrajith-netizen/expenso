/**
 * Expense reminders via Web Push.
 *
 * A device is subscribed for whoever is logged in on it; logging out removes
 * it, so reminders only reach devices where someone is currently signed in.
 */
import { pushApi } from '../api/push';

export type ReminderStatus =
  | 'unsupported'       // browser has no Web Push
  | 'needs-install'     // iPhone/iPad: only works once added to the Home Screen
  | 'denied'            // user blocked notifications in the browser
  | 'off'               // supported, not turned on yet
  | 'on';

export const isPushSupported = (): boolean =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

const isIos = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** The service worker registration, or null (e.g. the Vite dev server has none). */
const getRegistration = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return null;
  if (reg.active) return reg;
  // First load: wait (briefly) for the worker to activate.
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
  ]);
};

const urlBase64ToUint8Array = (base64: string): Uint8Array<ArrayBuffer> => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array): boolean => {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
};

const contentEncoding = (): string => {
  const encs = (PushManager as unknown as { supportedContentEncodings?: string[] }).supportedContentEncodings;
  return encs?.includes('aes128gcm') || !encs ? 'aes128gcm' : 'aesgcm';
};

export const getReminderStatus = async (): Promise<ReminderStatus> => {
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  const reg = await getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub ? 'on' : 'off';
};

/**
 * Subscribe this device (creating or refreshing the browser subscription) and
 * register it with the API for the logged-in user. Must be called from a click
 * the first time, because it may show the browser's permission prompt.
 */
export const enableReminders = async (): Promise<ReminderStatus> => {
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!isPushSupported()) return 'unsupported';

  const permission = Notification.permission === 'granted'
    ? 'granted'
    : await Notification.requestPermission();
  if (permission === 'denied') return 'denied';
  if (permission !== 'granted') return 'off';

  const reg = await getRegistration();
  if (!reg) throw new Error('Reminders need the installed app or the live site (no service worker here).');

  const config = await pushApi.config();
  if (!config.enabled || !config.public_key) throw new Error('Reminders are not set up on the server yet.');
  const key = urlBase64ToUint8Array(config.public_key);

  let sub = await reg.pushManager.getSubscription();
  // Server keys changed → the old subscription can no longer receive our pushes.
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }

  await pushApi.subscribe(sub.toJSON(), contentEncoding());
  return 'on';
};

/** Re-register silently on app start when permission was already given. */
export const syncReminders = async (): Promise<void> => {
  if (!isPushSupported() || Notification.permission !== 'granted') return;
  try {
    await enableReminders();
  } catch {
    // Best effort — the Profile page shows a clear error if the user turns it on manually.
  }
};

/** Remove this device from the logged-in user's reminders (logout / turn off). */
export const disableReminders = async (): Promise<void> => {
  if (!isPushSupported()) return;
  const reg = await getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  try {
    await pushApi.unsubscribe(sub.endpoint);
  } catch {
    // Still drop the browser subscription; the server forgets dead ones on the next send.
  }
  await sub.unsubscribe();
};

/** Close any reminder notification still sitting in the tray. */
export const clearReminderNotifications = async (): Promise<void> => {
  const reg = await getRegistration().catch(() => null);
  const list = await reg?.getNotifications({ tag: 'expense-reminder' });
  list?.forEach((n) => n.close());
};

/** The slot of a reminder still waiting in the tray, which is then cleared. */
export const takePendingReminder = async (): Promise<string | null> => {
  const reg = await getRegistration().catch(() => null);
  const list = (await reg?.getNotifications({ tag: 'expense-reminder' })) ?? [];
  if (list.length === 0) return null;
  const slot = (list[list.length - 1].data as { slot?: string } | null)?.slot ?? 'night';
  list.forEach((n) => n.close());
  return slot;
};

/** Local dismissal of the "turn on reminders" prompt. */
const PROMPT_KEY = 'expenso_reminder_prompt_dismissed';
export const isPromptDismissed = (): boolean => {
  try { return localStorage.getItem(PROMPT_KEY) === '1'; } catch { return false; }
};
export const dismissPrompt = (): void => {
  try { localStorage.setItem(PROMPT_KEY, '1'); } catch { /* ignore */ }
};
