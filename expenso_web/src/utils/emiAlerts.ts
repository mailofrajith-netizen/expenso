import type { EmiAlert } from '../types';

export type EmiAlertStatus = 'due_today' | 'due_tomorrow' | null;

export function getEmiAlertStatus(alert: EmiAlert): EmiAlertStatus {
  const today = new Date();
  const dayOfMonth = today.getDate();
  const lastRecorded = alert.last_emi_recorded_date
    ? new Date(alert.last_emi_recorded_date)
    : null;

  // Skip if EMI was already recorded this month
  if (lastRecorded) {
    const sameMonth =
      lastRecorded.getFullYear() === today.getFullYear() &&
      lastRecorded.getMonth() === today.getMonth();
    if (sameMonth) return null;
  }

  if (dayOfMonth === alert.emi_debit_day) return 'due_today';
  if (dayOfMonth === alert.emi_debit_day - 1) return 'due_tomorrow';
  return null;
}

export function getActiveEmiAlerts(alerts: EmiAlert[]) {
  return alerts
    .map(a => ({ alert: a, status: getEmiAlertStatus(a) }))
    .filter(x => x.status !== null) as { alert: EmiAlert; status: 'due_today' | 'due_tomorrow' }[];
}
