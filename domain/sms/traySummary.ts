/**
 * Bank SMS tray line: Amount | Payee | Date | Time.
 * Blank parts are left out (no payee hit, or a date with no clock).
 */

export function formatSmsTraySummary(parts: {
  amount: string;
  payee?: string | null;
  date?: string | null;
  time?: string | null;
}): string {
  return [parts.amount, parts.payee, parts.date, parts.time]
    .map((part) => (part ?? '').trim())
    .filter((part) => part.length > 0)
    .join(' | ');
}
