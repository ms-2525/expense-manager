/**
 * Account types storage seam (PRD §9.1, §27.3b).
 *
 * Order model (keep it simple):
 * - The list is ordered top → bottom by `sort_order` (0 = top).
 * - UI holds that list in memory (cache). Drag / A→Z rewrites positions
 *   0..n-1 and persists only `sort_order` — no timestamps involved.
 * - `created_at` / `updated_at` columns may still exist in SQLite for
 *   schema compatibility; the app does not read or depend on them.
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { nowIso } from './ids';
import { isUniqueConstraintError } from './sqliteErrors';

/** System seed names — fixed; cannot delete. */
export const SYSTEM_ACCOUNT_TYPE_NAMES = [
  'Bank',
  'Cash',
  'Wallet',
  'Credit card',
] as const;

export type SystemAccountTypeName = (typeof SYSTEM_ACCOUNT_TYPE_NAMES)[number];

/** Legacy enum codes from pre-03b builds → display names. */
export const LEGACY_ACCOUNT_TYPE_CODES: Record<string, SystemAccountTypeName> =
  {
    bank: 'Bank',
    cash: 'Cash',
    wallet: 'Wallet',
    credit_card: 'Credit card',
  };

/** App-facing type — order is `sortOrder` only (top = 0). */
export type AccountTypeRow = {
  userId: string;
  name: string;
  isSystem: boolean;
  isCreditCard: boolean;
  /** Position in the list: 0 = top. */
  sortOrder: number;
};

type DbRow = {
  user_id: string;
  name: string;
  is_system: number;
  is_credit_card: number;
  sort_order: number;
};

function mapRow(row: DbRow): AccountTypeRow {
  return {
    userId: row.user_id,
    name: row.name,
    isSystem: row.is_system === 1,
    isCreditCard: row.is_credit_card === 1,
    sortOrder: row.sort_order,
  };
}

export const accountTypeInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
  isCreditCard: z.boolean().optional().default(false),
});

export type AccountTypeInput = z.infer<typeof accountTypeInputSchema>;

export async function listAccountTypes(
  db: AppDatabase,
  userId: string,
): Promise<AccountTypeRow[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT user_id, name, is_system, is_credit_card, sort_order
     FROM account_types
     WHERE user_id = ?
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getAccountType(
  db: AppDatabase,
  userId: string,
  name: string,
): Promise<AccountTypeRow | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT user_id, name, is_system, is_credit_card, sort_order
     FROM account_types
     WHERE user_id = ? AND name = ?`,
    userId,
    name,
  );
  return row ? mapRow(row) : null;
}

/** Resolve card-kind for an account type name (blank → not card). */
export async function isCreditCardType(
  db: AppDatabase,
  userId: string,
  typeName: string | null | undefined,
): Promise<boolean> {
  if (!typeName?.trim()) return false;
  const row = await getAccountType(db, userId, typeName.trim());
  return row?.isCreditCard ?? false;
}

/**
 * Seed the four system types if this user has none.
 * Safe to call on launch after migration.
 */
export async function ensureSystemAccountTypes(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const existing = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM account_types WHERE user_id = ?`,
    userId,
  );
  if ((existing?.c ?? 0) > 0) return;

  const now = nowIso();
  const seeds: {
    name: SystemAccountTypeName;
    isCreditCard: boolean;
    sortOrder: number;
  }[] = [
    { name: 'Bank', isCreditCard: false, sortOrder: 0 },
    { name: 'Cash', isCreditCard: false, sortOrder: 1 },
    { name: 'Wallet', isCreditCard: false, sortOrder: 2 },
    { name: 'Credit card', isCreditCard: true, sortOrder: 3 },
  ];

  for (const seed of seeds) {
    await db.runAsync(
      `INSERT INTO account_types (
        user_id, name, is_system, is_credit_card, sort_order, created_at, updated_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?)`,
      userId,
      seed.name,
      seed.isCreditCard ? 1 : 0,
      seed.sortOrder,
      now,
      now,
    );
  }
}

export async function createAccountType(
  db: AppDatabase,
  userId: string,
  input: AccountTypeInput,
): Promise<AccountTypeRow> {
  const parsed = accountTypeInputSchema.parse(input);
  const name = parsed.name.trim();
  const now = nowIso();

  const existing = await listAccountTypes(db, userId);
  const sortOrder = nextSortOrder(existing.map((t) => t.sortOrder));

  try {
    await db.runAsync(
      `INSERT INTO account_types (
        user_id, name, is_system, is_credit_card, sort_order, created_at, updated_at
      ) VALUES (?, ?, 0, ?, ?, ?, ?)`,
      userId,
      name,
      parsed.isCreditCard ? 1 : 0,
      sortOrder,
      now,
      now,
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('An account type with this name already exists.');
    }
    throw error;
  }

  const created = await getAccountType(db, userId, name);
  if (!created) {
    throw new Error('Account type was not saved. Please try again.');
  }
  return created;
}

/**
 * Rename type (cascade accounts.type) and/or update card flag.
 * System types may change card flag only when renaming is allowed for display...
 * System types: rename blocked (seed names fixed by default).
 */
export async function updateAccountType(
  db: AppDatabase,
  userId: string,
  currentName: string,
  input: { name?: string; isCreditCard?: boolean },
): Promise<AccountTypeRow> {
  const existing = await getAccountType(db, userId, currentName);
  if (!existing) {
    throw new Error('Account type not found.');
  }

  const nextName =
    input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName) {
    throw new Error('Name is required.');
  }
  if (nextName.length > 40) {
    throw new Error('Name is too long.');
  }

  if (existing.isSystem && nextName !== existing.name) {
    throw new Error('System account types cannot be renamed.');
  }

  const nextIsCard =
    input.isCreditCard !== undefined
      ? input.isCreditCard
      : existing.isCreditCard;

  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await withDbTransaction(db, async () => {
        if (nextName !== existing.name) {
          // Insert new row, cascade accounts, delete old (PK is user_id+name).
          // Placeholder timestamps only satisfy NOT NULL schema columns.
          await db.runAsync(
            `INSERT INTO account_types (
              user_id, name, is_system, is_credit_card, sort_order, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            userId,
            nextName,
            existing.isSystem ? 1 : 0,
            nextIsCard ? 1 : 0,
            existing.sortOrder,
            now,
            now,
          );
          await db.runAsync(
            `UPDATE accounts SET type = ?, updated_at = ?
             WHERE user_id = ? AND type = ?`,
            nextName,
            now,
            userId,
            existing.name,
          );
          await db.runAsync(
            `DELETE FROM account_types WHERE user_id = ? AND name = ?`,
            userId,
            existing.name,
          );
        } else {
          await db.runAsync(
            `UPDATE account_types SET is_credit_card = ?
             WHERE user_id = ? AND name = ?`,
            nextIsCard ? 1 : 0,
            userId,
            existing.name,
          );
        }

        // If type is no longer card-kind, clear card fields on accounts.
        if (!nextIsCard) {
          await db.runAsync(
            `UPDATE accounts SET
              credit_limit_minor = NULL,
              billing_cycle_day = NULL,
              payment_due_day = NULL,
              updated_at = ?
             WHERE user_id = ? AND type = ?`,
            now,
            userId,
            nextName,
          );
        }
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('System')) {
      throw error;
    }
    if (isUniqueConstraintError(error)) {
      throw new Error('An account type with this name already exists.');
    }
    throw error;
  }

  const updated = await getAccountType(db, userId, nextName);
  if (!updated) {
    throw new Error('Account type was not updated. Please try again.');
  }
  return updated;
}

/** How many accounts currently use this type name (for delete warnings). */
export async function countAccountsUsingType(
  db: AppDatabase,
  userId: string,
  typeName: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM accounts WHERE user_id = ? AND type = ?`,
    userId,
    typeName,
  );
  return row?.c ?? 0;
}

/**
 * Delete non-system type → accounts.type null; clear card fields on those rows.
 */
export async function deleteAccountType(
  db: AppDatabase,
  userId: string,
  name: string,
): Promise<void> {
  const existing = await getAccountType(db, userId, name);
  if (!existing) {
    throw new Error('Account type not found.');
  }
  if (existing.isSystem) {
    throw new Error('System account types cannot be deleted.');
  }

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE accounts SET
          type = NULL,
          credit_limit_minor = NULL,
          billing_cycle_day = NULL,
          payment_due_day = NULL,
          updated_at = ?
         WHERE user_id = ? AND type = ?`,
        now,
        userId,
        name,
      );
      await db.runAsync(
        `DELETE FROM account_types WHERE user_id = ? AND name = ?`,
        userId,
        name,
      );
    });
  });
}

/**
 * Persist list order only.
 *
 * IMPORTANT: This is a pure UPDATE of `sort_order`.
 * It does NOT delete or recreate account type rows.
 * (Delete/insert only happens when you rename a type, because the PK is name.)
 *
 * Top of list → sort_order 0, next → 1, …
 */
export async function reorderAccountTypes(
  db: AppDatabase,
  userId: string,
  orderedNames: string[],
): Promise<void> {
  if (orderedNames.length === 0) return;

  const update = buildDenseSortOrderUpdate(
    'account_types',
    'name',
    orderedNames,
    userId,
  );
  if (!update) return;

  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

/**
 * Reorder an in-memory list by name order — keeps the same row objects
 * (no clone). Does not touch the database.
 */
export function applyOrderToTypes(
  orderedNames: string[],
  current: AccountTypeRow[],
): AccountTypeRow[] {
  const byName = new Map(current.map((t) => [t.name, t]));
  const next: AccountTypeRow[] = [];
  for (const name of orderedNames) {
    const row = byName.get(name);
    if (row) next.push(row);
  }
  return next;
}

/** One-shot A→Z or Z→A — UPDATE sort_order only, then return list top→bottom. */
export async function sortAccountTypesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<AccountTypeRow[]> {
  const types = await listAccountTypes(db, userId);
  const orderedNames = applyAlphabeticalSortOrders(
    types,
    (t) => t.name,
    (t) => t.name,
    direction,
  ).map((a) => a.id);
  // DB: UPDATE sort_order only (no delete/insert).
  await reorderAccountTypes(db, userId, orderedNames);
  // Re-read so sortOrder fields match the dense 0..n-1 rewrite.
  return listAccountTypes(db, userId);
}
