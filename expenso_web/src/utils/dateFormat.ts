/**
 * Format a YYYY-MM-DD (or ISO) date string to DD-MM-YYYY.
 */
export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '—';
  const plain = dateStr.split('T')[0]; // strip time if ISO
  const parts = plain.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  return `${day}-${month}-${year}`;
};

/**
 * Returns today's date as YYYY-MM-DD (for max= attributes etc.)
 */
export const todayISO = (): string => new Date().toISOString().split('T')[0];

/**
 * Returns today's date formatted as DD-MM-YYYY for display.
 */
export const todayFormatted = (): string => formatDate(todayISO());
