import { useSyncExternalStore } from 'react';

// Chrome/Edge fire `beforeinstallprompt` once, early — often before React mounts —
// so it is captured at module load (imported from main.tsx) and kept here.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e as BeforeInstallPromptEvent;
  notify();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  deferredPrompt = null;
  notify();
});

let snapshot = { canPrompt: !!deferredPrompt, installed };
const getSnapshot = () => {
  if (snapshot.canPrompt !== !!deferredPrompt || snapshot.installed !== installed) {
    snapshot = { canPrompt: !!deferredPrompt, installed };
  }
  return snapshot;
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// Returns true if the browser's install dialog was shown.
export const promptInstall = async (): Promise<boolean> => {
  if (!deferredPrompt) return false;
  const p = deferredPrompt;
  deferredPrompt = null;
  notify();
  await p.prompt();
  await p.userChoice;
  return true;
};

export const useInstallState = () => useSyncExternalStore(subscribe, getSnapshot);
