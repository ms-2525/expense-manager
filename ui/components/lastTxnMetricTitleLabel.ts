import { formatRelativeDayFromTodayLabel } from '@/domain/dates';

/**
 * Plain Last-txn title for a11y / tests.
 * Matches {@link LastTxnMetricTitle} copy: `Last txn` or `Last txn (3 days ago)`.
 */
export function lastTxnMetricTitleLabel(
  lastTxnIso: string | null | undefined,
  todayIso?: string,
): string {
  if (!lastTxnIso) return 'Last txn';
  return `Last txn (${formatRelativeDayFromTodayLabel(lastTxnIso, todayIso)})`;
}

export function lastTxnMetricTitleA11y(
  lastTxnIso: string | null | undefined,
  reconciled: boolean,
  todayIso?: string,
): string {
  const base = lastTxnMetricTitleLabel(lastTxnIso, todayIso);
  return reconciled ? `${base}, reconciled` : base;
}
