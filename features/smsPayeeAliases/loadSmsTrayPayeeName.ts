import type { AppDatabase } from '@/storage/local';
import { getMasterScope, listPayees } from '@/storage/local';

import { smsTrayPayeeName } from './domain/smsTrayPayee';
import { SMS_PAYEE_ALIASES_ENABLED } from './config';
import {
  groupAliasesByPayee,
  listPayeeAliasesForUser,
} from './storage/store';

/** Quiet-fill payee for one SMS body, using the same scope as SMS Add. */
export async function loadSmsTrayPayeeName(
  db: AppDatabase,
  userId: string,
  body: string,
  ownerAccountId: string | null,
): Promise<string | null> {
  if (!SMS_PAYEE_ALIASES_ENABLED) return null;
  const [payees, aliases, scope] = await Promise.all([
    listPayees(db, userId),
    listPayeeAliasesForUser(db, userId),
    getMasterScope(db, userId, 'payee'),
  ]);
  const byPayee = groupAliasesByPayee(aliases);
  return smsTrayPayeeName(
    body,
    scope,
    ownerAccountId,
    payees.map((payee) => ({
      id: payee.id,
      name: payee.name,
      accountId: payee.accountId,
      aliases: byPayee.get(payee.id) ?? [],
    })),
  );
}
