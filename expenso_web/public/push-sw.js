/*
 * Expense reminder push handling. Pulled into the generated Workbox service
 * worker through `workbox.importScripts` in vite.config.ts.
 *
 * - push:              show the reminder notification (sticky, one button) and
 *                      tell any open Expenso window to show the full-screen reminder.
 * - notificationclick: "Enter pending expenses" goes straight to Add Expense;
 *                      tapping the notification itself opens the full-screen reminder.
 */

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }

  const slot = data.slot || 'night';
  const title = data.title || 'Expenso reminder';

  event.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: data.body || 'Enter your pending expenses.',
      icon: '/pwa/icon-192.png',
      badge: '/pwa/icon-192.png',
      tag: 'expense-reminder',
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200],
      data: { slot, url: data.url || '/expenses/new' },
      actions: [{ action: 'enter', title: 'Enter pending expenses' }],
    });

    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    wins.forEach((w) => w.postMessage({ type: 'expense-reminder', slot, title: data.title, body: data.body }));
  })());
});

self.addEventListener('notificationclick', (event) => {
  const n = event.notification;
  n.close();

  const slot = (n.data && n.data.slot) || 'night';
  const direct = event.action === 'enter';
  const target = direct ? '/expenses/new' : '/dashboard?reminder=' + encodeURIComponent(slot);

  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((w) => new URL(w.url).origin === self.location.origin);

    if (win) {
      try { await win.focus(); } catch (e) { /* focus can be refused; message still lands */ }
      win.postMessage({ type: direct ? 'expense-reminder-enter' : 'expense-reminder-open', slot });
      return;
    }
    await self.clients.openWindow(target);
  })());
});
