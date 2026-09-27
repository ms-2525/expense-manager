/**
 * Accounts storage seam (PRD §9, §27.4).
 * Callers never write SQL or invent balance math.
 * Account type is a free-text name (or null); card behaviour via account_types.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import {
  nextSortOrder,
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';
import { assertIntegerMinor } from '@/domain/money';

import { listAccountNoteAttachmentStorageKeysForAccount } from './accountNotes';
import {
  listAttachmentStorageKeysForAccountTransactions,
  purgeAttachmentBytesByKeys,
} from './attachments';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import { isCreditCardType } from './accountTypes';
import { ensureSystemOthersForAccount } from './categories';
import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { getMasterScope } from './masterScope';
import { normalizeMasterIcon } from './normalizeMasterIcon';
import { clearSmsFingerprintsForAccountTransactions } from './smsHelper';
import { isUniqueConstraintError } from './sqliteErrors';
import { assertLedgerNameAvailable } from '@/features/billTracker/storage/nameClash';
import { deletePayeeAliasesForAccount } from '@/features/smsPayeeAliases/storage/store';

/** @deprecated Prefer display names from account_types; kept for migration tests. */
export const ACCOUNT_TYPES = [
  'Bank',
  'Cash',
  'Wallet',
  'Credit card',
] as const;

/** Account type name from account_types, or null when blank. */
export type AccountType = string | null;

export type Account = {
  id: string;
  userId: string;
  name: string;
  /** Type name (account_types.name) or null for blank. */
  type: AccountType;
  /** Resolved from account_types.is_credit_card; false when type is blank/unknown. */
  isCreditCard: boolean;
  openingBalanceMinor: number;
  openingAsOfDate: string;
  creditLimitMinor: number | null;
  billingCycleDay: number | null;
  /**
   * Payment grace period in whole days after statement close (typical 18–20).
   * Not a day-of-month. SQLite column remains `payment_due_day`.
   */
  paymentDueDay: number | null;
  /** Non-card floor for the header Remaining line; null = no floor. */
  minimumBalanceMinor: number | null;
  colorHex: string | null;
  icon: string | null;
  sortOrder: number | null;
  /**
   * 1 pt = ₹X in integer paise; 100 = ₹1.00 neutral.
   * Read-only here — written from `features/rewardConversion` storage.
   */
  rewardPointValuePaise: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Storage dates only — always ISO YYYY-MM-DD (never locale display). */
const isoDateSchema = z.string().superRefine((value, ctx) => {
  try {
    assertIsoDate(value);
  } catch (e) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        e instanceof DateFormatError
          ? e.message
          : 'Date must be stored as YYYY-MM-DD',
    });
  }
});

const dayOfMonthSchema = z
  .number()
  .int()
  .min(1)
  .max(31)
  .nullable()
  .optional();

/** Days after statement date (grace period). Column name remains payment_due_day. */
const paymentGraceDaysSchema = z
  .number()
  .int()
  .min(1)
  .max(45)
  .nullable()
  .optional();

/**
 * Shared create/update payload after UI has converted amounts to minor units.
 * Card-field rules are enforced at write time against account_types.is_credit_card.
 */
export const accountInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name is too long'),
  /** Type display name, or null for blank. */
  type: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .nullable(),
  openingBalanceMinor: z.number().int('Opening balance must be whole paise'),
  openingAsOfDate: isoDateSchema,
  creditLimitMinor: z.number().int().nullable().optional(),
  billingCycleDay: dayOfMonthSchema,
  /**
   * Payment grace period in days after statement close.
   * Stored in SQLite column `payment_due_day` (historical name).
   */
  paymentDueDay: paymentGraceDaysSchema,
  minimumBalanceMinor: z.number().int().nullable().optional(),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be #RRGGBB')
    .nullable()
    .optional(),
  /** Raw icon input; storage write normalizes to one grapheme or null. */
  icon: z.string().trim().min(1).max(40).nullable().optional(),
  sortOrder: z.number().int().nullable().optional(),
  /** Omit on create (always live). Edit persists when set. */
  isArchived: z.boolean().optional(),
});

export type AccountInput = z.infer<typeof accountInputSchema>;

type AccountRow = {
  id: string;
  user_id: string;
  name: string;
  type: string | null;
  is_credit_card?: number | null;
  opening_balance_minor: number;
  opening_as_of_date: string;
  credit_limit_minor: number | null;
  billing_cycle_day: number | null;
  payment_due_day: number | null;
  minimum_balance_minor?: number | null;
  color_hex: string | null;
  icon: string | null;
  sort_order: number | null;
  reward_point_value_paise?: number | null;
  is_archived: number;
  created_at: string;
  updated_at: string;
};

function mapRow(row: AccountRow): Account {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    isCreditCard: row.is_credit_card === 1,
    openingBalanceMinor: row.opening_balance_minor,
    openingAsOfDate: row.opening_as_of_date,
    creditLimitMinor: row.credit_limit_minor,
    billingCycleDay: row.billing_cycle_day,
    paymentDueDay: row.payment_due_day,
    // `?? null` covers test stand-ins and pre-v38 rows without the column.
    minimumBalanceMinor: row.minimum_balance_minor ?? null,
    colorHex: row.color_hex,
    icon: row.icon,
    sortOrder: row.sort_order,
    // Real column is NOT NULL DEFAULT 100; `?? 100` covers test stand-ins
    // and pre-v36 rows that never went through the migration.
    rewardPointValuePaise: row.reward_point_value_paise ?? 100,
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Fully resolved row values for insert/update (no undefined binds). */
type NormalizedAccountInput = {
  name: string;
  type: string | null;
  openingBalanceMinor: number;
  openingAsOfDate: string;
  creditLimitMinor: number | null;
  billingCycleDay: number | null;
  paymentDueDay: number | null;
  minimumBalanceMinor: number | null;
  colorHex: string | null;
  icon: string | null;
  sortOrder: number | null;
};

function normalizeInput(
  input: AccountInput,
  isCard: boolean,
): NormalizedAccountInput {
  const parsed = accountInputSchema.parse(input);
  assertIntegerMinor(parsed.openingBalanceMinor);
  if (parsed.creditLimitMinor != null) {
    assertIntegerMinor(parsed.creditLimitMinor);
    if (parsed.creditLimitMinor < 0) {
      throw new Error('Credit limit cannot be negative');
    }
  }
  if (parsed.minimumBalanceMinor != null) {
    assertIntegerMinor(parsed.minimumBalanceMinor);
    if (parsed.minimumBalanceMinor < 0) {
      throw new Error('Minimum balance cannot be negative');
    }
  }
  if (!isCard) {
    if (parsed.creditLimitMinor != null) {
      throw new Error('Credit limit is only for credit cards');
    }
    if (parsed.billingCycleDay != null) {
      throw new Error('Billing cycle day is only for credit cards');
    }
    if (parsed.paymentDueDay != null) {
      throw new Error('Payment grace period is only for credit cards');
    }
  } else {
    if (parsed.minimumBalanceMinor != null) {
      throw new Error('Minimum balance is not for credit cards');
    }
  }

  const typeName = parsed.type?.trim() ? parsed.type.trim() : null;

  return {
    name: parsed.name.trim(),
    type: typeName,
    openingBalanceMinor: parsed.openingBalanceMinor,
    openingAsOfDate: parsed.openingAsOfDate,
    creditLimitMinor: isCard ? (parsed.creditLimitMinor ?? null) : null,
    billingCycleDay: isCard ? (parsed.billingCycleDay ?? null) : null,
    paymentDueDay: isCard ? (parsed.paymentDueDay ?? null) : null,
    minimumBalanceMinor: isCard ? null : (parsed.minimumBalanceMinor ?? null),
    colorHex: parsed.colorHex ?? null,
    icon: normalizeMasterIcon(parsed.icon),
    sortOrder: parsed.sortOrder ?? null,
  };
}

const ACCOUNT_SELECT = `
  SELECT a.*,
    COALESCE(t.is_credit_card, 0) AS is_credit_card
  FROM accounts a
  LEFT JOIN account_types t
    ON t.user_id = a.user_id AND t.name = a.type
`;

export async function listAccounts(
  db: AppDatabase,
  userId: string,
): Promise<Account[]> {
  const rows = await db.getAllAsync<AccountRow>(
    `${ACCOUNT_SELECT}
     WHERE a.user_id = ? AND a.is_archived = 0
     ORDER BY
       CASE WHEN a.sort_order IS NULL THEN 1 ELSE 0 END,
       a.sort_order ASC,
       lower(a.name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

/** Home / Settings archive sections + analysis history. Not for new-money pickers. */
export async function listAccountsIncludingArchived(
  db: AppDatabase,
  userId: string,
): Promise<Account[]> {
  const rows = await db.getAllAsync<AccountRow>(
    `${ACCOUNT_SELECT}
     WHERE a.user_id = ?
     ORDER BY
       a.is_archived ASC,
       CASE WHEN a.sort_order IS NULL THEN 1 ELSE 0 END,
       a.sort_order ASC,
       lower(a.name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<Account | null> {
  const row = await db.getFirstAsync<AccountRow>(
    `${ACCOUNT_SELECT}
     WHERE a.id = ? AND a.user_id = ?`,
    accountId,
    userId,
  );
  return row ? mapRow(row) : null;
}

export async function createAccount(
  db: AppDatabase,
  userId: string,
  input: AccountInput,
): Promise<Account> {
  const typeName = input.type?.trim() ? input.type.trim() : null;
  const isCard = await isCreditCardType(db, userId, typeName);
  const data = normalizeInput(input, isCard);
  await assertLedgerNameAvailable(db, userId, data.name);
  const id = newId();
  const now = nowIso();

  // Append at end of list when caller doesn't set sort_order.
  let sortOrder = data.sortOrder;
  if (sortOrder == null) {
    const existing = await listAccounts(db, userId);
    sortOrder = nextSortOrder(
      existing.map((a) => a.sortOrder).filter((n): n is number => n != null),
    );
  }

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO accounts (
          id, user_id, name, type,
          opening_balance_minor, opening_as_of_date,
          credit_limit_minor, billing_cycle_day, payment_due_day,
          minimum_balance_minor,
          color_hex, icon, sort_order, is_archived,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        id,
        userId,
        data.name,
        data.type,
        data.openingBalanceMinor,
        data.openingAsOfDate,
        data.creditLimitMinor,
        data.billingCycleDay,
        data.paymentDueDay,
        data.minimumBalanceMinor,
        data.colorHex,
        data.icon,
        sortOrder,
        now,
        now,
      );

      // Account-wise categories: new account starts empty except system Others (§9.5).
      const catScope = await getMasterScope(db, userId, 'category');
      if (catScope === 'account_wise') {
        await ensureSystemOthersForAccount(db, userId, id);
      }
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('An account with this name already exists.');
    }
    throw error;
  }

  const created = await getAccount(db, userId, id);
  if (!created) {
    throw new Error('Account was not saved. Please try again.');
  }
  // Home / Cards / global list must not soft-paint without this account.
  invalidatePaintsForAccounts(userId, [id], 'accounts');
  return created;
}

export async function updateAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
  input: AccountInput,
): Promise<Account> {
  const existing = await getAccount(db, userId, accountId);
  if (!existing) {
    throw new Error('Account not found.');
  }

  const typeName = input.type?.trim() ? input.type.trim() : null;
  const isCard = await isCreditCardType(db, userId, typeName);
  const data = normalizeInput(input, isCard);
  await assertLedgerNameAvailable(db, userId, data.name, {
    accountId,
  });
  // Form edits omit sortOrder (null after normalize). List reorder owns order —
  // never wipe an existing position on a normal field save.
  const sortOrder =
    input.sortOrder !== undefined && input.sortOrder !== null
      ? data.sortOrder
      : existing.sortOrder;
  const nextArchived = input.isArchived ?? existing.isArchived;
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await withDbTransaction(db, async () => {
        const result = await db.runAsync(
          `UPDATE accounts SET
            name = ?,
            type = ?,
            opening_balance_minor = ?,
            opening_as_of_date = ?,
            credit_limit_minor = ?,
            billing_cycle_day = ?,
            payment_due_day = ?,
            minimum_balance_minor = ?,
            color_hex = ?,
            icon = ?,
            sort_order = ?,
            is_archived = ?,
            updated_at = ?
          WHERE id = ? AND user_id = ?`,
          data.name,
          data.type,
          data.openingBalanceMinor,
          data.openingAsOfDate,
          data.creditLimitMinor,
          data.billingCycleDay,
          data.paymentDueDay,
          data.minimumBalanceMinor,
          data.colorHex,
          data.icon,
          sortOrder,
          nextArchived ? 1 : 0,
          now,
          accountId,
          userId,
        );

        if (result.changes === 0) {
          throw new Error('Account was not updated. Please try again.');
        }

        // Closed pot: stop new catch-up. Unarchive does not resume.
        if (!existing.isArchived && nextArchived) {
          await db.runAsync(
            `UPDATE recurring_templates
             SET is_active = 0, updated_at = ?
             WHERE user_id = ?
               AND is_active = 1
               AND (outflow_account_id = ? OR inflow_account_id = ?)`,
            now,
            userId,
            accountId,
            accountId,
          );
        }
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Account')) {
      throw error;
    }
    if (isUniqueConstraintError(error)) {
      throw new Error('An account with this name already exists.');
    }
    throw error;
  }

  const updated = await getAccount(db, userId, accountId);
  if (!updated) {
    throw new Error('Account was not updated. Please try again.');
  }
  invalidatePaintsForAccounts(userId, [accountId], 'accounts');
  return updated;
}

/**
 * Delete account and cascade (PRD §9.4):
 * - All transactions that touch the account (outflow or inflow — includes transfers)
 * - Clears reverse refund links that pointed at those txs
 * - Deletes Account-wise masters (not SET NULL — that collides with global uniques)
 * - Pauses recurring templates that used the account (same as archive)
 * - Then deletes the account row
 *
 * Caller must run the two-warning UX + Excel backup urge before calling.
 */
export async function deleteAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  const existing = await getAccount(db, userId, accountId);
  if (!existing) {
    throw new Error('Account not found.');
  }

  const noteAttachmentKeys =
    await listAccountNoteAttachmentStorageKeysForAccount(
      db,
      userId,
      accountId,
    );
  const txnAttachmentKeys =
    await listAttachmentStorageKeysForAccountTransactions(
      db,
      userId,
      accountId,
    );

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      // Clear refund links that pointed at txs we are about to delete.
      await db.runAsync(
        `UPDATE transactions
         SET linked_transaction_id = NULL,
             updated_at = ?
         WHERE user_id = ?
           AND linked_transaction_id IN (
             SELECT id FROM transactions
             WHERE user_id = ?
               AND (outflow_account_id = ? OR inflow_account_id = ?)
           )`,
        nowIso(),
        userId,
        userId,
        accountId,
        accountId,
      );

      // Tags join rows cascade via FK when supported; explicit delete is safe.
      await db.runAsync(
        `DELETE FROM transaction_tags
         WHERE user_id = ?
           AND transaction_id IN (
             SELECT id FROM transactions
             WHERE user_id = ?
               AND (outflow_account_id = ? OR inflow_account_id = ?)
           )`,
        userId,
        userId,
        accountId,
        accountId,
      );

      // Before txn DELETE — free SMS fingerprints linked to those rows.
      await clearSmsFingerprintsForAccountTransactions(db, userId, accountId);

      await db.runAsync(
        `DELETE FROM transactions
         WHERE user_id = ?
           AND (outflow_account_id = ? OR inflow_account_id = ?)`,
        userId,
        accountId,
        accountId,
      );

      // Account-wise masters belong to this pot. SET NULL would collide with
      // global unique indexes (Others / copied names) and cashback_rates has
      // no ON DELETE. Delete the scoped rows, then pause templates.
      await db.runAsync(
        `DELETE FROM budgets
         WHERE user_id = ?
           AND category_id IN (
             SELECT id FROM categories WHERE account_id = ? AND user_id = ?
           )`,
        userId,
        accountId,
        userId,
      );
      await db.runAsync(
        `DELETE FROM subcategories WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      await db.runAsync(
        `DELETE FROM categories WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      await db.runAsync(
        `DELETE FROM tags WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      // Explicit even though payee_id has ON DELETE CASCADE — FK
      // enforcement is per connection. Must run before the payees DELETE.
      await deletePayeeAliasesForAccount(db, userId, accountId);
      await db.runAsync(
        `DELETE FROM payees WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      await db.runAsync(
        `DELETE FROM payment_modes WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      await db.runAsync(
        `DELETE FROM cashback_rates WHERE account_id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      await db.runAsync(
        `UPDATE recurring_templates
         SET is_active = 0,
             outflow_account_id = CASE WHEN outflow_account_id = ? THEN NULL ELSE outflow_account_id END,
             inflow_account_id = CASE WHEN inflow_account_id = ? THEN NULL ELSE inflow_account_id END,
             updated_at = ?
         WHERE user_id = ?
           AND (outflow_account_id = ? OR inflow_account_id = ?)`,
        accountId,
        accountId,
        nowIso(),
        userId,
        accountId,
        accountId,
      );

      const result = await db.runAsync(
        `DELETE FROM accounts WHERE id = ? AND user_id = ?`,
        accountId,
        userId,
      );
      if (result.changes === 0) {
        throw new Error('Account was not deleted. Please try again.');
      }
    });
  });

  await purgeAttachmentBytesByKeys([
    ...noteAttachmentKeys,
    ...txnAttachmentKeys,
  ]);
  invalidatePaintsForAccounts(userId, [accountId], 'accounts');
}

/**
 * Persist account list order only (UPDATE sort_order).
 * Top of list → 0; Home and pickers use this order.
 */
export async function reorderAccounts(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;

  const update = buildDenseSortOrderUpdate(
    'accounts',
    'id',
    orderedIds,
    userId,
  );
  if (!update) return;

  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

/** One-shot A→Z / Z→A on account names; returns list in new order. */
export async function sortAccountsAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<Account[]> {
  const accounts = await listAccounts(db, userId);
  const plan = planAlphabeticalListOrder(accounts, {
    getId: (a) => a.id,
    getSortKey: (a) => a.name,
    direction,
  });
  for (const ids of plan.orderedIdGroups) {
    await reorderAccounts(db, userId, ids);
  }
  return plan.rows;
}

/** Transaction count touching this account (outflow or inflow). */
export async function countAccountTransactions(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<number> {
  const impact = await getAccountDeleteImpact(db, userId, accountId);
  return impact.transactionCount;
}

/**
 * Quantified cascade impact for account delete warnings (PRD §9.4).
 * Counts every transaction that touches the account (expense/income/transfer).
 */
export async function getAccountDeleteImpact(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<{ transactionCount: number; transferCount: number }> {
  const row = await db.getFirstAsync<{ total: number; transfers: number }>(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN type = 'transfer' THEN 1 ELSE 0 END), 0) AS transfers
     FROM transactions
     WHERE user_id = ?
       AND (outflow_account_id = ? OR inflow_account_id = ?)`,
    userId,
    accountId,
    accountId,
  );
  return {
    transactionCount: row?.total ?? 0,
    transferCount: row?.transfers ?? 0,
  };
}
