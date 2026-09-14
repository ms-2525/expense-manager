import type { AppDatabase } from '@/storage/local/dbWrite';

import { stampedRewardPointValuePaise } from '../storage/stamp';

function fakeDb(row: { reward_point_value_paise: unknown } | null) {
  const getFirstAsync = jest.fn(async () => row);
  return {
    db: { getFirstAsync } as unknown as AppDatabase,
    getFirstAsync,
  };
}

describe('stampedRewardPointValuePaise', () => {
  it('reads the live account value', async () => {
    const { db, getFirstAsync } = fakeDb({ reward_point_value_paise: 25 });
    await expect(
      stampedRewardPointValuePaise(db, 'user-1', 'card-1'),
    ).resolves.toBe(25);
    expect(getFirstAsync).toHaveBeenCalledWith(
      expect.stringContaining('FROM accounts'),
      'card-1',
      'user-1',
    );
  });

  it('identity at neutral 100', async () => {
    const { db } = fakeDb({ reward_point_value_paise: 100 });
    await expect(
      stampedRewardPointValuePaise(db, 'user-1', 'card-1'),
    ).resolves.toBe(100);
  });

  it('no primary account → 100 without querying', async () => {
    const { db, getFirstAsync } = fakeDb({ reward_point_value_paise: 25 });
    await expect(
      stampedRewardPointValuePaise(db, 'user-1', null),
    ).resolves.toBe(100);
    expect(getFirstAsync).not.toHaveBeenCalled();
  });

  it('missing account row / invalid stored value → 100', async () => {
    const missing = fakeDb(null);
    await expect(
      stampedRewardPointValuePaise(missing.db, 'user-1', 'card-1'),
    ).resolves.toBe(100);

    for (const stored of [0, -1, 1.5, null, undefined, '25']) {
      const { db } = fakeDb({ reward_point_value_paise: stored });
      await expect(
        stampedRewardPointValuePaise(db, 'user-1', 'card-1'),
      ).resolves.toBe(100);
    }
  });
});
