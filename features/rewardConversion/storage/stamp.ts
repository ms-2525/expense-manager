/**
 * Live snapshot for transaction writes: read the primary account’s current
 * `reward_point_value_paise` (fallback neutral 100). Every write host
 * (create / update / bulk apply / Excel import) calls this — never a
 * client-sent snapshot.
 */

import type { AppDatabase } from '@/storage/local/dbWrite';

import { REWARD_POINT_VALUE_PAISE_DEFAULT } from '../domain/parseInput';
import { readAccountRewardPointValueOrNull } from './accountValue';

export async function stampedRewardPointValuePaise(
  db: AppDatabase,
  userId: string,
  primaryAccountId: string | null,
): Promise<number> {
  if (!primaryAccountId) return REWARD_POINT_VALUE_PAISE_DEFAULT;
  const paise = await readAccountRewardPointValueOrNull(
    db,
    userId,
    primaryAccountId,
  );
  return paise ?? REWARD_POINT_VALUE_PAISE_DEFAULT;
}
