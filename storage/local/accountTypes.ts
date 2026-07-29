/**
 * Account types storage seam (PRD §9.1, §27.3b).
 * Name is the natural key; card behaviour via is_credit_card.
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  assignDenseSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';

import type { AppDatabase } from './db';
import { nowIso } from './ids';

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

export type AccountTypeRow = {
  userId: string;
  name: string;
  isSystem: boolean;
  isCreditCard: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type DbRow = {
  user_id: string;
  name: string;
  is_system: number;
  is_credit_card: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

function mapRow(row: DbRow): AccountTypeRow {
  return {
    userId: row.user_id,
    name: row.name,
    isSystem: row.is_system === 1,
    isCreditCard: row.is_credit_card === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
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

function isUniqueNameError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    /unique/i.test(message) ||
    /constraint/i.test(message) ||
    message.includes('idx_account_types_user_name') ||
    message.includes('PRIMARY KEY')
  );
}

export async function listAccountTypes(
  db: AppDatabase,
  userId: string,
): Promise<AccountTypeRow[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT * FROM account_types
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
    `SELECT * FROM account_types WHERE user_id = ? AND name = ?`,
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
    if (isUniqueNameError(error)) {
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
    await db.withTransactionAsync(async () => {
      if (nextName !== existing.name) {
        // Insert new row, cascade accounts, delete old (PK is user_id+name).
        await db.runAsync(
          `INSERT INTO account_types (
            user_id, name, is_system, is_credit_card, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          userId,
          nextName,
          existing.isSystem ? 1 : 0,
          nextIsCard ? 1 : 0,
          existing.sortOrder,
          existing.createdAt,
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
          `UPDATE account_types SET
            is_credit_card = ?,
            updated_at = ?
           WHERE user_id = ? AND name = ?`,
          nextIsCard ? 1 : 0,
          now,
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
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('System')) {
      throw error;
    }
    if (isUniqueNameError(error)) {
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
  await db.withTransactionAsync(async () => {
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
}

/** Persist full order after drag (dense 0..n-1). */
export async function reorderAccountTypes(
  db: AppDatabase,
  userId: string,
  orderedNames: string[],
): Promise<void> {
  const assignments = assignDenseSortOrders(orderedNames);
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    for (const { id: name, sortOrder } of assignments) {
      await db.runAsync(
        `UPDATE account_types SET sort_order = ?, updated_at = ?
         WHERE user_id = ? AND name = ?`,
        sortOrder,
        now,
        userId,
        name,
      );
    }
  });
}

/** One-shot A→Z or Z→A rewrite of all sort_order values. */
export async function sortAccountTypesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<AccountTypeRow[]> {
  const types = await listAccountTypes(db, userId);
  const assignments = applyAlphabeticalSortOrders(
    types,
    (t) => t.name,
    (t) => t.name,
    direction,
  );
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    for (const { id: name, sortOrder } of assignments) {
      await db.runAsync(
        `UPDATE account_types SET sort_order = ?, updated_at = ?
         WHERE user_id = ? AND name = ?`,
        sortOrder,
        now,
        userId,
        name,
      );
    }
  });
  return listAccountTypes(db, userId);
}
