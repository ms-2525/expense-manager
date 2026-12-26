/**
 * Payee alias CRUD + uniqueness against names and aliases in the same scope.
 */

import type { Payee } from '@/storage/local/payees';
import {
  runDbWrite,
  withDbTransaction,
  type AppDatabase,
} from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

import {
  duplicateInList,
  findPhraseConflict,
  phraseConflictMessage,
  phraseUniqueKey,
  skipOwnAliases,
  skipOwnName,
  validateAlias,
  type PhrasePoolEntry,
} from '../domain';

export type PayeeAlias = {
  id: string;
  userId: string;
  payeeId: string;
  alias: string;
  sortOrder: number;
};

type AliasRow = {
  id: string;
  user_id: string;
  payee_id: string;
  alias: string;
  sort_order: number;
};

function mapAlias(row: AliasRow): PayeeAlias {
  return {
    id: row.id,
    userId: row.user_id,
    payeeId: row.payee_id,
    alias: row.alias,
    sortOrder: row.sort_order,
  };
}

export async function listPayeeAliasesForUser(
  db: AppDatabase,
  userId: string,
): Promise<PayeeAlias[]> {
  const rows = await db.getAllAsync<AliasRow>(
    `SELECT id, user_id, payee_id, alias, sort_order
     FROM payee_aliases
     WHERE user_id = ?
     ORDER BY payee_id, sort_order, alias`,
    userId,
  );
  return rows.map(mapAlias);
}

export async function listPayeeAliasesForPayee(
  db: AppDatabase,
  userId: string,
  payeeId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ alias: string }>(
    `SELECT alias FROM payee_aliases
     WHERE user_id = ? AND payee_id = ?
     ORDER BY sort_order, alias`,
    userId,
    payeeId,
  );
  return rows.map((row) => row.alias);
}

export function groupAliasesByPayee(
  aliases: readonly PayeeAlias[],
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of aliases) {
    const list = map.get(row.payeeId);
    if (list) list.push(row.alias);
    else map.set(row.payeeId, [row.alias]);
  }
  return map;
}

export async function loadPhrasePool(
  db: AppDatabase,
  userId: string,
  accountId: string | null,
): Promise<PhrasePoolEntry[]> {
  const nameSql =
    accountId == null
      ? `SELECT id, name FROM payees WHERE user_id = ? AND account_id IS NULL`
      : `SELECT id, name FROM payees WHERE user_id = ? AND account_id = ?`;
  const nameParams =
    accountId == null ? [userId] : [userId, accountId];
  const names = await db.getAllAsync<{ id: string; name: string }>(
    nameSql,
    ...nameParams,
  );

  const aliasSql =
    accountId == null
      ? `SELECT a.payee_id AS payee_id, a.alias AS alias
         FROM payee_aliases a
         INNER JOIN payees p ON p.id = a.payee_id
         WHERE a.user_id = ? AND p.account_id IS NULL`
      : `SELECT a.payee_id AS payee_id, a.alias AS alias
         FROM payee_aliases a
         INNER JOIN payees p ON p.id = a.payee_id
         WHERE a.user_id = ? AND p.account_id = ?`;
  const aliases = await db.getAllAsync<{ payee_id: string; alias: string }>(
    aliasSql,
    ...nameParams,
  );

  const pool: PhrasePoolEntry[] = [];
  for (const row of names) {
    pool.push({ payeeId: row.id, kind: 'name', text: row.name });
  }
  for (const row of aliases) {
    pool.push({ payeeId: row.payee_id, kind: 'alias', text: row.alias });
  }
  return pool;
}

export async function assertPayeeNameAvailable(
  db: AppDatabase,
  userId: string,
  name: string,
  opts: { accountId: string | null; excludePayeeId?: string | null },
): Promise<void> {
  const pool = await loadPhrasePool(db, userId, opts.accountId);
  const skip = opts.excludePayeeId
    ? skipOwnName(opts.excludePayeeId)
    : undefined;
  const hit = findPhraseConflict(name, pool, skip);
  if (hit) throw new Error(phraseConflictMessage(name));
}

export async function replacePayeeAliases(
  db: AppDatabase,
  userId: string,
  payeeId: string,
  aliases: readonly string[],
  opts?: { alreadyInWrite?: boolean },
): Promise<string[]> {
  const parsed: string[] = [];
  for (const raw of aliases) {
    const next = validateAlias(raw);
    if (!next.ok) throw new Error(next.error);
    if (duplicateInList(next.value, parsed)) {
      throw new Error(phraseConflictMessage(next.value));
    }
    parsed.push(next.value);
  }

  const write = async () => {
    const payee = await db.getFirstAsync<{
      id: string;
      account_id: string | null;
    }>(
      `SELECT id, account_id FROM payees WHERE user_id = ? AND id = ?`,
      userId,
      payeeId,
    );
    if (!payee) throw new Error('Payee not found.');

    const pool = await loadPhrasePool(db, userId, payee.account_id);
    for (const alias of parsed) {
      const hit = findPhraseConflict(alias, pool, skipOwnAliases(payeeId));
      if (hit) throw new Error(phraseConflictMessage(alias));
    }

    const applyAliases = async () => {
      await db.runAsync(
        `DELETE FROM payee_aliases WHERE user_id = ? AND payee_id = ?`,
        userId,
        payeeId,
      );
      const now = nowIso();
      for (let i = 0; i < parsed.length; i += 1) {
        await db.runAsync(
          `INSERT INTO payee_aliases (
            id, user_id, payee_id, alias, sort_order, created_at
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          newId(),
          userId,
          payeeId,
          parsed[i],
          i,
          now,
        );
      }
    };
    if (typeof db.isInTransactionSync === 'function' && db.isInTransactionSync()) {
      await applyAliases();
    } else {
      await withDbTransaction(db, applyAliases);
    }
  };

  if (opts?.alreadyInWrite) {
    await write();
  } else {
    await runDbWrite(write);
  }
  return parsed;
}

/**
 * Delete one payee's aliases. No write lock — call from inside
 * runDbWrite/withDbTransaction (payee delete, scope conversion).
 */
export async function deletePayeeAliases(
  db: AppDatabase,
  userId: string,
  payeeId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM payee_aliases WHERE user_id = ? AND payee_id = ?`,
    userId,
    payeeId,
  );
}

/**
 * Delete aliases of one account's payees (account delete). Explicit even
 * though payee_id has ON DELETE CASCADE — FK enforcement is per connection.
 * No write lock — caller owns the write.
 */
export async function deletePayeeAliasesForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM payee_aliases
      WHERE user_id = ?
        AND payee_id IN (
          SELECT id FROM payees WHERE user_id = ? AND account_id = ?
        )`,
    userId,
    userId,
    accountId,
  );
}

/**
 * Copy every alias from one payee to another, keeping text + add order.
 * Scope conversion Global → Account-wise: one copy per account clone.
 * No write lock — caller owns the write.
 */
export async function copyPayeeAliases(
  db: AppDatabase,
  userId: string,
  fromPayeeId: string,
  toPayeeId: string,
): Promise<void> {
  if (fromPayeeId === toPayeeId) return;
  const aliases = await listPayeeAliasesForPayee(db, userId, fromPayeeId);
  if (aliases.length === 0) return;
  const now = nowIso();
  for (let i = 0; i < aliases.length; i += 1) {
    await db.runAsync(
      `INSERT INTO payee_aliases (
        id, user_id, payee_id, alias, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      newId(),
      userId,
      toPayeeId,
      aliases[i],
      i,
      now,
    );
  }
}

/**
 * Move aliases onto the surviving payee (scope-merge Account-wise →
 * Global): appends source aliases the survivor lacks (same unique pool —
 * trim ends, ignore capitals), keeps survivor order, then deletes the
 * source rows. No write lock — caller owns the write.
 */
export async function movePayeeAliases(
  db: AppDatabase,
  userId: string,
  fromPayeeId: string,
  toPayeeId: string,
): Promise<void> {
  if (fromPayeeId === toPayeeId) return;
  const [source, target] = await Promise.all([
    listPayeeAliasesForPayee(db, userId, fromPayeeId),
    listPayeeAliasesForPayee(db, userId, toPayeeId),
  ]);
  if (source.length === 0) return;
  const seen = new Set(target.map((alias) => phraseUniqueKey(alias)));
  let order = target.length;
  const now = nowIso();
  for (const alias of source) {
    const key = phraseUniqueKey(alias);
    if (seen.has(key)) continue;
    seen.add(key);
    await db.runAsync(
      `INSERT INTO payee_aliases (
        id, user_id, payee_id, alias, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      newId(),
      userId,
      toPayeeId,
      alias,
      order,
      now,
    );
    order += 1;
  }
  await deletePayeeAliases(db, userId, fromPayeeId);
}

export async function listPayeesWithAliases(
  db: AppDatabase,
  userId: string,
  listPayees: (
    db: AppDatabase,
    userId: string,
  ) => Promise<Payee[]>,
): Promise<Array<Payee & { aliases: string[] }>> {
  const [rows, aliases] = await Promise.all([
    listPayees(db, userId),
    listPayeeAliasesForUser(db, userId),
  ]);
  const grouped = groupAliasesByPayee(aliases);
  return rows.map((row) => ({
    ...row,
    aliases: grouped.get(row.id) ?? [],
  }));
}
