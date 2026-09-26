/**
 * One bank amount per account per calendar day.
 * The app figure is not stored here — callers read it from the ledger balance.
 */

import { z } from 'zod';

import { DateFormatError, assertIsoDate } from '@/domain/dates';
import { bankCheckStartsOnMessage } from '@/domain/bankCheck';

import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import { isUniqueConstraintError } from './sqliteErrors';

export const BANK_CHECK_DUPLICATE_MESSAGE =
  'This day already has a bank check.';

export type BankCheckDay = {
  id: string;
  accountId: string;
  checkDate: string;
  amountMinor: number;
  createdAt: string;
  updatedAt: string;
};

type BankCheckRow = {
  id: string;
  account_id: string;
  check_date: string;
  amount_minor: number;
  created_at: string;
  updated_at: string;
};

const writeSchema = z.object({
  accountId: z.string().trim().min(1, 'Account is required'),
  checkDate: z.string().superRefine((value, ctx) => {
    try {
      assertIsoDate(value);
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          error instanceof DateFormatError
            ? error.message
            : 'Date must be stored as YYYY-MM-DD',
      });
    }
  }),
  amountMinor: z.number().int('Amount must be whole paise'),
});

function mapRow(row: BankCheckRow): BankCheckDay {
  return {
    id: row.id,
    accountId: row.account_id,
    checkDate: row.check_date,
    amountMinor: row.amount_minor,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Check the date and amount.';
}

async function readOpeningDate(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ opening_as_of_date: string }>(
    `SELECT opening_as_of_date
     FROM accounts
     WHERE user_id = ? AND id = ?`,
    userId,
    accountId,
  );
  return row?.opening_as_of_date ?? null;
}

async function prepareWrite(
  db: AppDatabase,
  userId: string,
  input: { accountId: string; checkDate: string; amountMinor: number },
): Promise<z.infer<typeof writeSchema>> {
  const parsed = writeSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(firstIssue(parsed.error));
  }
  const opening = await readOpeningDate(db, userId, parsed.data.accountId);
  if (!opening) {
    throw new Error('Account not found.');
  }
  if (parsed.data.checkDate < opening) {
    throw new Error(bankCheckStartsOnMessage(opening));
  }
  return parsed.data;
}

async function findByDate(
  db: AppDatabase,
  userId: string,
  accountId: string,
  checkDate: string,
): Promise<BankCheckDay | null> {
  const row = await db.getFirstAsync<BankCheckRow>(
    `SELECT id, account_id, check_date, amount_minor, created_at, updated_at
     FROM bank_check_days
     WHERE user_id = ? AND account_id = ? AND check_date = ?`,
    userId,
    accountId,
    checkDate,
  );
  return row ? mapRow(row) : null;
}

async function findById(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<BankCheckDay | null> {
  const row = await db.getFirstAsync<BankCheckRow>(
    `SELECT id, account_id, check_date, amount_minor, created_at, updated_at
     FROM bank_check_days
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function listBankCheckDays(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<BankCheckDay[]> {
  const rows = await db.getAllAsync<BankCheckRow>(
    `SELECT id, account_id, check_date, amount_minor, created_at, updated_at
     FROM bank_check_days
     WHERE user_id = ? AND account_id = ?
     ORDER BY check_date DESC`,
    userId,
    accountId,
  );
  return rows.map(mapRow);
}

/** Every saved day, for Home’s per-account last-transaction tick. */
export async function listBankCheckDaysForUser(
  db: AppDatabase,
  userId: string,
): Promise<BankCheckDay[]> {
  const rows = await db.getAllAsync<BankCheckRow>(
    `SELECT id, account_id, check_date, amount_minor, created_at, updated_at
     FROM bank_check_days
     WHERE user_id = ?
     ORDER BY check_date DESC`,
    userId,
  );
  return rows.map(mapRow);
}

async function insertRow(
  db: AppDatabase,
  userId: string,
  id: string,
  data: { accountId: string; checkDate: string; amountMinor: number },
  now: string,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO bank_check_days (
      id, user_id, account_id, check_date, amount_minor, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id,
    userId,
    data.accountId,
    data.checkDate,
    data.amountMinor,
    now,
    now,
  );
}

async function updateRow(
  db: AppDatabase,
  userId: string,
  id: string,
  checkDate: string,
  amountMinor: number,
  now: string,
): Promise<void> {
  const result = await db.runAsync(
    `UPDATE bank_check_days
     SET check_date = ?, amount_minor = ?, updated_at = ?
     WHERE user_id = ? AND id = ?`,
    checkDate,
    amountMinor,
    now,
    userId,
    id,
  );
  if (result.changes === 0) {
    throw new Error('Bank check not found.');
  }
}

/** First save for a day. A second row for the same account and day is refused. */
export async function insertBankCheckDay(
  db: AppDatabase,
  userId: string,
  input: { accountId: string; checkDate: string; amountMinor: number },
): Promise<BankCheckDay> {
  const data = await prepareWrite(db, userId, input);
  const existing = await findByDate(db, userId, data.accountId, data.checkDate);
  if (existing) {
    throw new Error(BANK_CHECK_DUPLICATE_MESSAGE);
  }
  const id = newId();
  const now = nowIso();
  await runDbWrite(async () => {
    try {
      await insertRow(db, userId, id, data, now);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(BANK_CHECK_DUPLICATE_MESSAGE);
      }
      throw error;
    }
  });
  // A saved day changes which row shows the tick — drop ledger / Home paints.
  invalidatePaintsForAccounts(userId, [data.accountId]);
  const saved = await findById(db, userId, id);
  if (!saved) throw new Error('Bank check was not saved.');
  return saved;
}

/**
 * Save from the popup. The date in the field is the day that is written.
 * A free date on an edit moves that row. A date that already has a figure
 * updates that figure and leaves every other day as it was.
 */
export async function saveBankCheckDay(
  db: AppDatabase,
  userId: string,
  input: {
    accountId: string;
    checkDate: string;
    amountMinor: number;
    editingId?: string | null;
  },
): Promise<BankCheckDay> {
  const data = await prepareWrite(db, userId, input);
  const now = nowIso();
  let savedId = '';
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const onDate = await findByDate(
        db,
        userId,
        data.accountId,
        data.checkDate,
      );
      const editing = input.editingId
        ? await findById(db, userId, input.editingId)
        : null;
      if (input.editingId && (!editing || editing.accountId !== data.accountId)) {
        throw new Error('Bank check not found.');
      }
      if (onDate && (!editing || onDate.id !== editing.id)) {
        await updateRow(
          db,
          userId,
          onDate.id,
          data.checkDate,
          data.amountMinor,
          now,
        );
        savedId = onDate.id;
        return;
      }
      if (editing) {
        await updateRow(db, userId, editing.id, data.checkDate, data.amountMinor, now);
        savedId = editing.id;
        return;
      }
      savedId = newId();
      try {
        await insertRow(db, userId, savedId, data, now);
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new Error(BANK_CHECK_DUPLICATE_MESSAGE);
        }
        throw error;
      }
    });
  });
  // A saved day changes which row shows the tick — drop ledger / Home paints.
  invalidatePaintsForAccounts(userId, [data.accountId]);
  const saved = await findById(db, userId, savedId);
  if (!saved) throw new Error('Bank check was not saved.');
  return saved;
}

export async function deleteBankCheckDay(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await findById(db, userId, id);
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `DELETE FROM bank_check_days WHERE user_id = ? AND id = ?`,
      userId,
      id,
    );
    if (result.changes === 0) {
      throw new Error('Bank check not found.');
    }
  });
  if (existing) {
    // Removing the day removes only its tick reason — paints must re-read.
    invalidatePaintsForAccounts(userId, [existing.accountId]);
  }
}
