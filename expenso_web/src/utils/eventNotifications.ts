/**
 * Desktop/phone notifications for calendar events.
 *
 * These are page notifications, not push: they can only be raised while
 * Expenso is open in a tab. There is no service worker in this app, so
 * nothing can wake it in the background — the bell in the header is the
 * always-available half of this, and the Calendar page says as much rather
 * than letting anyone rely on a reminder that cannot arrive.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export const notificationPermission = (): NotificationPermissionState =>
  supported() ? (Notification.permission as NotificationPermissionState) : 'unsupported';

export const requestNotificationPermission = async (): Promise<NotificationPermissionState> => {
  if (!supported()) return 'unsupported';
  try {
    return (await Notification.requestPermission()) as NotificationPermissionState;
  } catch {
    // Older Safari rejects rather than resolving; treat it as simply not granted.
    return notificationPermission();
  }
};

/**
 * Remembers which events have already been announced, so reopening the app
 * five times on the day of an event does not raise five notifications.
 *
 * Keyed by event id AND date: an event moved to another day is worth
 * announcing again. Stored per browser, which is the right scope — it mirrors
 * "have I already seen this on this device".
 */
const SEEN_KEY = 'expenso.notifiedEvents';

const readSeen = (): string[] => {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    // Private windows and blocked site data both land here. Losing the record
    // means at worst a repeated reminder, so carry on regardless.
    return [];
  }
};

const writeSeen = (ids: string[]) => {
  try {
    // Keep the list from growing without bound; 100 is far more than a day's worth.
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    /* nothing to do — see readSeen */
  }
};

export interface NotifiableEvent {
  id:          number;
  event_date:  string;
  description: string;
  status:      'today' | 'tomorrow';
}

/**
 * Raise a notification for each event happening today that has not been
 * announced on this device yet. Returns how many were shown.
 *
 * Tomorrow's events are deliberately NOT popped up — they are a heads-up for
 * the bell, and a popup a day early trains people to dismiss them.
 */
export const notifyDueEvents = (events: NotifiableEvent[]): number => {
  if (!supported() || Notification.permission !== 'granted') return 0;

  const seen  = readSeen();
  const fresh = events.filter(
    (e) => e.status === 'today' && !seen.includes(`${e.id}:${e.event_date}`),
  );

  if (fresh.length === 0) return 0;

  for (const event of fresh) {
    try {
      new Notification('Expenso reminder', {
        body: event.description,
        // Replaces rather than stacks if the same event somehow fires twice.
        tag:  `expenso-event-${event.id}`,
        icon: '/favicon.svg',
      });
    } catch {
      // Some browsers throw when constructing a Notification outside a user
      // gesture. Nothing to recover — the bell still shows the event.
    }
  }

  writeSeen([...seen, ...fresh.map((e) => `${e.id}:${e.event_date}`)]);

  return fresh.length;
};
