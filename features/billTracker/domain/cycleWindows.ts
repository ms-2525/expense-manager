/**
 * Last closed + open current windows for a tracker.
 * Reuses credit-card statement calendar math (close inclusive, due = close + grace).
 */

import {
  buildStatementWindows,
  type StatementWindow,
} from '@/domain/dates';

export type TrackerStatementPair = {
  lastClosed: StatementWindow | null;
  current: StatementWindow;
};

export function trackerStatementPair(
  todayIso: string,
  billingCycleDay: number,
  paymentGraceDays: number,
): TrackerStatementPair {
  const windows = buildStatementWindows(
    todayIso,
    billingCycleDay,
    paymentGraceDays,
    1,
  );
  const current = windows[0];
  if (!current || !current.isOpen) {
    throw new Error('Expected an open statement window.');
  }
  const lastClosed = windows[1] && !windows[1].isOpen ? windows[1] : null;
  return { lastClosed, current };
}
