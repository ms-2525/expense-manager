/**
 * Accounts storage seam (PRD §9, §27.4).
 * Callers never write SQL or invent balance math.
 * Account type is a free-text name (or null); card behaviour via account_types.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import { assertIntegerMinor } from '@/domain/money';

import { isCreditCardType } from './accountTypes';
import type { AppDatabase } from './db';
import { newId, nowIso } from './ids';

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
  colorHex: string | null;
  icon: string | null;
  sortOrder: number | null;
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
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be #RRGGBB')
    .nullable()
    .optional(),
  /** Free-form emoji / short glyph (not limited to a fixed icon set). */
  icon: z.string().trim().min(1).max(16).nullable().optional(),
  sortOrder: z.number().int().nullable().optional(),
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
  color_hex: string | null;
  icon: string | null;
  sort_order: number | null;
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
    colorHex: row.color_hex,
    icon: row.icon,
    sortOrder: row.sort_order,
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
    colorHex: parsed.colorHex ?? null,
    icon: parsed.icon ?? null,
    sortOrder: parsed.sortOrder ?? null,
  };
}

function isUniqueNameError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    /unique/i.test(message) ||
    /constraint/i.test(message) ||
    message.includes('idx_accounts_user_name')
  );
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
  const id = newId();
  const now = nowIso();

  try {
    await db.runAsync(
      `INSERT INTO accounts (
        id, user_id, name, type,
        opening_balance_minor, opening_as_of_date,
        credit_limit_minor, billing_cycle_day, payment_due_day,
        color_hex, icon, sort_order, is_archived,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      id,
      userId,
      data.name,
      data.type,
      data.openingBalanceMinor,
      data.openingAsOfDate,
      data.creditLimitMinor,
      data.billingCycleDay,
      data.paymentDueDay,
      data.colorHex,
      data.icon,
      data.sortOrder,
      now,
      now,
    );
  } catch (error) {
    if (isUniqueNameError(error)) {
      throw new Error('An account with this name already exists.');
    }
    throw error;
  }

  const created = await getAccount(db, userId, id);
  if (!created) {
    throw new Error('Account was not saved. Please try again.');
  }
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
  const now = nowIso();

  try {
    const result = await db.runAsync(
      `UPDATE accounts SET
        name = ?,
        type = ?,
        opening_balance_minor = ?,
        opening_as_of_date = ?,
        credit_limit_minor = ?,
        billing_cycle_day = ?,
        payment_due_day = ?,
        color_hex = ?,
        icon = ?,
        sort_order = ?,
        updated_at = ?
      WHERE id = ? AND user_id = ?`,
      data.name,
      data.type,
      data.openingBalanceMinor,
      data.openingAsOfDate,
      data.creditLimitMinor,
      data.billingCycleDay,
      data.paymentDueDay,
      data.colorHex,
      data.icon,
      data.sortOrder,
      now,
      accountId,
      userId,
    );

    if (result.changes === 0) {
      throw new Error('Account was not updated. Please try again.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Account')) {
      throw error;
    }
    if (isUniqueNameError(error)) {
      throw new Error('An account with this name already exists.');
    }
    throw error;
  }

  const updated = await getAccount(db, userId, accountId);
  if (!updated) {
    throw new Error('Account was not updated. Please try again.');
  }
  return updated;
}

/** Transaction count touching this account (outflow or inflow). */
export async function countAccountTransactions(
  db: AppDatabase,
  accountId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transactions
     WHERE outflow_account_id = ? OR inflow_account_id = ?`,
    accountId,
    accountId,
  );
  return row?.c ?? 0;
}
