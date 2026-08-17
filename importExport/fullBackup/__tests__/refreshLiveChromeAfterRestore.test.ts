import {
  markStatementHorizonSynced,
  needsStatementHorizonSync,
  resetStatementHorizonSyncForTests,
} from '@/application/cards/statementHorizonSyncGate';

import { refreshLiveChromeAfterRestore } from '../refreshLiveChromeAfterRestore';

describe('refreshLiveChromeAfterRestore', () => {
  beforeEach(() => {
    resetStatementHorizonSyncForTests();
  });

  it('clears same-day statement-horizon memory so a post-restore refresh is not skipped', async () => {
    markStatementHorizonSynced('2026-08-15');
    expect(needsStatementHorizonSync('2026-08-15')).toBe(false);

    await refreshLiveChromeAfterRestore();

    expect(needsStatementHorizonSync('2026-08-15')).toBe(true);
  });

  it('still runs later chrome when one refresher throws', async () => {
    const refreshPinStatus = jest.fn(async () => {
      throw new Error('pin read failed');
    });
    const refreshSmsFeatureToggles = jest.fn(async () => undefined);
    const refreshSmsInbox = jest.fn(async () => undefined);
    const refreshCardReminders = jest.fn(async () => undefined);

    await expect(
      refreshLiveChromeAfterRestore({
        refreshPinStatus,
        refreshSmsFeatureToggles,
        refreshSmsInbox,
        refreshCardReminders,
      }),
    ).resolves.toBeUndefined();

    expect(refreshPinStatus).toHaveBeenCalledTimes(1);
    expect(refreshSmsFeatureToggles).toHaveBeenCalledTimes(1);
    expect(refreshSmsInbox).toHaveBeenCalledTimes(1);
    expect(refreshCardReminders).toHaveBeenCalledTimes(1);
  });
});
