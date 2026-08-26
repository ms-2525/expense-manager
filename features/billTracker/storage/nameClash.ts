/**
 * Cross-list unique names: every account (any type) and every bill tracker.
 * Pure SQL — do not import accounts.ts (host hook lives there instead).
 */

import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  ledgerNameClashMessage,
  normalizeLedgerDisplayName,
  type LedgerNameClashKind,
} from '../domain/name';

export type LedgerNameClashExclude = {
  accountId?: string;
  trackerId?: string;
};

export async function findLedgerNameClash(
  db: AppDatabase,
  userId: string,
  rawName: string,
  exclude: LedgerNameClashExclude = {},
): Promise<LedgerNameClashKind | null> {
  const name = normalizeLedgerDisplayName(rawName);
  if (!name) return null;

  const account = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM accounts
     WHERE user_id = ? AND lower(name) = lower(?)
     ${exclude.accountId ? 'AND id != ?' : ''}
     LIMIT 1`,
    ...(exclude.accountId
      ? [userId, name, exclude.accountId]
      : [userId, name]),
  );
  if (account) return 'account';

  const tracker = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM bill_trackers
     WHERE user_id = ? AND lower(name) = lower(?)
     ${exclude.trackerId ? 'AND id != ?' : ''}
     LIMIT 1`,
    ...(exclude.trackerId
      ? [userId, name, exclude.trackerId]
      : [userId, name]),
  );
  if (tracker) return 'tracker';

  return null;
}

export async function assertLedgerNameAvailable(
  db: AppDatabase,
  userId: string,
  rawName: string,
  exclude: LedgerNameClashExclude = {},
): Promise<void> {
  const clash = await findLedgerNameClash(db, userId, rawName, exclude);
  if (clash) {
    throw new Error(ledgerNameClashMessage(clash));
  }
}
