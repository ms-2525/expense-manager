/**
 * Account reward point value — SQLite read/write for the feature.
 * Deliberately outside `accountInputSchema` / the Account form: the value is
 * only written from the Reward conversion sheet.
 */

import { z } from 'zod';

import { nowIso } from '@/storage/local/ids';
import { invalidatePaintsForAccounts } from '@/storage/local/paintInvalidation';
import { runDbWrite, type AppDatabase } from '@/storage/local/dbWrite';

import {
  REWARD_POINT_VALUE_PAISE_DEFAULT,
  REWARD_POINT_VALUE_PAISE_MAX,
  REWARD_POINT_VALUE_PAISE_MIN,
} from '../domain/parseInput';

/** Integer paise in [1, 100000] (₹0.01 – ₹1,000.00). */
export const rewardPointValuePaiseSchema = z
  .number()
  .int()
  .min(REWARD_POINT_VALUE_PAISE_MIN)
  .max(REWARD_POINT_VALUE_PAISE_MAX);

/**
 * Raw column read shared by the editor (account row required) and the write
 * stamp (missing row is neutral). Legacy / invalid values fall back to
 * neutral ₹1.00.
 */
export async function readAccountRewardPointValueOrNull(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<number | null> {
  const row = await db.getFirstAsync<{
    reward_point_value_paise: number | null;
  }>(
    `SELECT reward_point_value_paise
     FROM accounts
     WHERE id = ? AND user_id = ?`,
    accountId,
    userId,
  );
  if (!row) return null;
  const parsed = rewardPointValuePaiseSchema.safeParse(
    row.reward_point_value_paise,
  );
  return parsed.success ? parsed.data : REWARD_POINT_VALUE_PAISE_DEFAULT;
}

/**
 * Current value for one account. Missing row throws; legacy / invalid value
 * falls back to the neutral ₹1.00.
 */
export async function readAccountRewardPointValue(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<number> {
  const value = await readAccountRewardPointValueOrNull(db, userId, accountId);
  if (value == null) throw new Error('Account not found.');
  return value;
}

/** Write one account value (Zod [1, 100000]); returns the parsed paise. */
export async function updateAccountRewardPointValue(
  db: AppDatabase,
  userId: string,
  accountId: string,
  paise: number,
): Promise<number> {
  const parsed = rewardPointValuePaiseSchema.safeParse(paise);
  if (!parsed.success) {
    throw new Error(
      'Reward point value must be between 0.01 and 1,000.00.',
    );
  }

  await runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE accounts
       SET reward_point_value_paise = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      parsed.data,
      nowIso(),
      accountId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Account was not updated. Please try again.');
    }
  });

  // Home / ledger / cards paints embed Account rows — same rule as core
  // account writes (no second cache).
  invalidatePaintsForAccounts(userId, [accountId], 'accounts');

  return parsed.data;
}
