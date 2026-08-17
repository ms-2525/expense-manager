/**
 * After a successful full restore the ledger is already replaced.
 * Refresh in-memory chrome; never throw — a chrome miss must not undo restore.
 */

import { resetStatementHorizonSync } from '@/application/cards/statementHorizonSyncGate';

export type LiveChromeRefreshers = {
  refreshPinStatus?: () => Promise<void>;
  refreshSmsFeatureToggles?: () => Promise<void>;
  refreshSmsInbox?: () => Promise<void>;
  refreshCardReminders?: () => Promise<void>;
};

export async function refreshLiveChromeAfterRestore(
  refreshers: LiveChromeRefreshers = {},
): Promise<void> {
  resetStatementHorizonSync();
  const steps = [
    refreshers.refreshPinStatus,
    refreshers.refreshSmsFeatureToggles,
    refreshers.refreshSmsInbox,
    refreshers.refreshCardReminders,
  ];
  for (const step of steps) {
    if (!step) continue;
    try {
      await step();
    } catch {
      // Auxiliary — ledger stays restored.
    }
  }
}
