import { getTransactionCreateAllowance } from '../freemium';
import type { AppDatabase } from '../db';

describe('getTransactionCreateAllowance', () => {
  it('stub returns unlimited remaining until ticket 12', async () => {
    const db = {} as AppDatabase;
    await expect(getTransactionCreateAllowance(db, 'user-1')).resolves.toEqual({
      remaining: null,
    });
  });
});
