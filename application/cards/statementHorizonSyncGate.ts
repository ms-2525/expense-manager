/**
 * Statement-generated alarms are a 6-month calendar list.
 * Refresh at most once per civil day (plus explicit account-change sync).
 */

import { shouldRefreshStatementGeneratedHorizon } from '@/domain/creditCardStatus';

let lastHorizonSyncIso: string | null = null;

export function needsStatementHorizonSync(todayIso: string): boolean {
  return shouldRefreshStatementGeneratedHorizon(lastHorizonSyncIso, todayIso);
}

export function markStatementHorizonSynced(todayIso: string): void {
  lastHorizonSyncIso = todayIso;
}

/**
 * Drop the same-day skip after a full books replace (restore / wipe).
 * Otherwise `refreshSchedule` would skip statement jobs until tomorrow.
 */
export function resetStatementHorizonSync(): void {
  lastHorizonSyncIso = null;
}

/** Test alias — same as {@link resetStatementHorizonSync}. */
export const resetStatementHorizonSyncForTests = resetStatementHorizonSync;
