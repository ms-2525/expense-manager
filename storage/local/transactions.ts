/**
 * Transactions storage (PRD §10, §27.11).
 * Deep module: CRUD, T-id sequence, tags join, ledger with domain balances.
 * Callers never invent balance math or display ids.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import { subcategoryMatchesCategory } from '@/domain/masters';
import {
  accountMoneyKind,
  assertIntegerMinor,
  computeRunningBalances,
  signedDeltaForAccount,
  type AccountMoneyKind,
  type LedgerDeltaInput,
  type RunningBalanceLine,
} from '@/domain/money';

import { getAccount, type Account } from './accounts';
import { getCategory } from './categories';
import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { normalizeOptionalText } from './normalizeOptionalText';
import { getSubcategory } from './subcategories';

export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionStatus = 'manual' | 'recurring';

export type Transaction = {
  id: string;
  userId: string;
  displayId: string;
  transactionDate: string;
  transactionTime: string | null;
  sortKey: number;
  type: TransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  paymentModeId: string | null;
  payeeId: string | null;
  remarks: string | null;
  cashbackPercentBp: number;
  linkedTransactionId: string | null;
  isReconciled: boolean;
  status: TransactionStatus;
  recurringTemplateId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Tag ids in master sort_order when loaded. */
  tagIds: string[];
};

/** Create/update payload after UI converted display → minor / ISO. */
export const transactionInputSchema = z
  .object({
    type: z.enum(['income', 'expense', 'transfer']),
    transactionDate: z.string().superRefine((value, ctx) => {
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
    }),
    transactionTime: z.string().trim().min(1).max(16).nullable().optional(),
    incomeAmountMinor: z.number().int(),
    expenseAmountMinor: z.number().int(),
    transferAmountMinor: z.number().int(),
    outflowAccountId: z.string().trim().min(1).nullable().optional(),
    inflowAccountId: z.string().trim().min(1).nullable().optional(),
    categoryId: z.string().trim().min(1).nullable().optional(),
    subcategoryId: z.string().trim().min(1).nullable().optional(),
    paymentModeId: z.string().trim().min(1).nullable().optional(),
    payeeId: z.string().trim().min(1).nullable().optional(),
    remarks: z.string().max(2000).nullable().optional(),
    /** Basis points; 500 = 5.00%. */
    cashbackPercentBp: z.number().int().min(0).max(100_000).optional(),
    tagIds: z.array(z.string().trim().min(1)).optional(),
    isReconciled: z.boolean().optional(),
    linkedTransactionId: z.string().trim().min(1).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const income = data.incomeAmountMinor;
    const expense = data.expenseAmountMinor;
    const transfer = data.transferAmountMinor;

    const nonZeroRoles = [
      income !== 0 ? 'income' : null,
      expense !== 0 ? 'expense' : null,
      transfer !== 0 ? 'transfer' : null,
    ].filter(Boolean);

    if (data.type === 'income') {
      if (expense !== 0 || transfer !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Income must only use the income amount.',
        });
      }
      if (income === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Income amount is required.',
        });
      }
      if (!data.inflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Account is required for income.',
        });
      }
      if (data.outflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Income must not set an outflow account.',
        });
      }
      if (!data.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Category is required for income.',
        });
      }
    } else if (data.type === 'expense') {
      if (income !== 0 || transfer !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Expense must only use the expense amount.',
        });
      }
      if (expense === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Expense amount is required.',
        });
      }
      if (!data.outflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Account is required for expense.',
        });
      }
      if (data.inflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Expense must not set an inflow account.',
        });
      }
      if (!data.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Category is required for expense.',
        });
      }
    } else {
      // transfer
      if (income !== 0 || expense !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Transfer must only use the transfer amount.',
        });
      }
      if (transfer <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Transfer amount must be greater than zero.',
        });
      }
      if (!data.outflowAccountId || !data.inflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Transfer requires both From and To accounts.',
        });
      } else if (data.outflowAccountId === data.inflowAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'From and To accounts must be different.',
        });
      }
      if (data.categoryId || data.subcategoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Transfer cannot have a category.',
        });
      }
    }

    if (nonZeroRoles.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only one amount role may be non-zero.',
      });
    }
  });

export type TransactionInput = z.infer<typeof transactionInputSchema>;

type TxRow = {
  id: string;
  user_id: string;
  display_id: string;
  transaction_date: string;
  transaction_time: string | null;
  sort_key: number;
  type: TransactionType;
  income_amount_minor: number;
  expense_amount_minor: number;
  transfer_amount_minor: number;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payment_mode_id: string | null;
  payee_id: string | null;
  remarks: string | null;
  cashback_percent_bp: number;
  linked_transaction_id: string | null;
  is_reconciled: number;
  status: TransactionStatus;
  recurring_template_id: string | null;
  created_at: string;
  updated_at: string;
};

function mapRow(row: TxRow, tagIds: string[] = []): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    displayId: row.display_id,
    transactionDate: row.transaction_date,
    transactionTime: row.transaction_time,
    sortKey: row.sort_key,
    type: row.type,
    incomeAmountMinor: row.income_amount_minor,
    expenseAmountMinor: row.expense_amount_minor,
    transferAmountMinor: row.transfer_amount_minor,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    paymentModeId: row.payment_mode_id,
    payeeId: row.payee_id,
    remarks: row.remarks,
    cashbackPercentBp: row.cashback_percent_bp,
    linkedTransactionId: row.linked_transaction_id,
    isReconciled: row.is_reconciled === 1,
    status: row.status,
    recurringTemplateId: row.recurring_template_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tagIds,
  };
}

/** Format display id T-000001 from sequence number. */
export function formatDisplayTxnId(seq: number): string {
  if (!Number.isInteger(seq) || seq < 1) {
    throw new Error(`Invalid transaction sequence: ${seq}`);
  }
  return `T-${String(seq).padStart(6, '0')}`;
}

/**
 * Next display id that createTransaction will assign (does not consume seq).
 * For New-transaction header only — race if another create wins first.
 */
export async function peekNextDisplayTxnId(
  db: AppDatabase,
  userId: string,
): Promise<string | null> {
  const profile = await db.getFirstAsync<{ next_display_txn_seq: number }>(
    `SELECT next_display_txn_seq FROM user_profile WHERE id = ?`,
    userId,
  );
  if (!profile) return null;
  try {
    return formatDisplayTxnId(profile.next_display_txn_seq);
  } catch {
    return null;
  }
}

export function transactionToLedgerDelta(tx: Transaction): LedgerDeltaInput {
  return {
    id: tx.id,
    transactionDate: tx.transactionDate,
    transactionTime: tx.transactionTime,
    sortKey: tx.sortKey,
    createdAt: tx.createdAt,
    type: tx.type,
    incomeAmountMinor: tx.incomeAmountMinor,
    expenseAmountMinor: tx.expenseAmountMinor,
    transferAmountMinor: tx.transferAmountMinor,
    outflowAccountId: tx.outflowAccountId,
    inflowAccountId: tx.inflowAccountId,
  };
}

const TX_SELECT = `
  SELECT id, user_id, display_id, transaction_date, transaction_time, sort_key,
         type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
         outflow_account_id, inflow_account_id, category_id, subcategory_id,
         payment_mode_id, payee_id, remarks, cashback_percent_bp,
         linked_transaction_id, is_reconciled, status, recurring_template_id,
         created_at, updated_at
  FROM transactions
`;

/** SQL ORDER matching §10.6 (domain re-sorts for safety on pure path). */
const TX_ORDER = `
  ORDER BY transaction_date ASC,
           CASE WHEN transaction_time IS NULL THEN 0 ELSE 1 END,
           transaction_time ASC,
           sort_key ASC,
           created_at ASC
`;

async function loadTagIds(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ tag_id: string }>(
    `SELECT tt.tag_id
     FROM transaction_tags tt
     INNER JOIN tags t ON t.id = tt.tag_id AND t.user_id = tt.user_id
     WHERE tt.transaction_id = ? AND tt.user_id = ?
     ORDER BY t.sort_order ASC, lower(t.name) ASC`,
    transactionId,
    userId,
  );
  return rows.map((r) => r.tag_id);
}

async function loadTagIdsForMany(
  db: AppDatabase,
  userId: string,
  transactionIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (transactionIds.length === 0) return map;

  // Load all tags for user txs in one query when possible.
  const placeholders = transactionIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<{
    transaction_id: string;
    tag_id: string;
  }>(
    `SELECT tt.transaction_id, tt.tag_id
     FROM transaction_tags tt
     INNER JOIN tags t ON t.id = tt.tag_id AND t.user_id = tt.user_id
     WHERE tt.user_id = ? AND tt.transaction_id IN (${placeholders})
     ORDER BY t.sort_order ASC, lower(t.name) ASC`,
    userId,
    ...transactionIds,
  );

  for (const id of transactionIds) {
    map.set(id, []);
  }
  for (const row of rows) {
    const list = map.get(row.transaction_id);
    if (list) list.push(row.tag_id);
  }
  return map;
}

type NormalizedTx = {
  type: TransactionType;
  transactionDate: string;
  transactionTime: string | null;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  paymentModeId: string | null;
  payeeId: string | null;
  remarks: string | null;
  cashbackPercentBp: number;
  tagIds: string[];
  isReconciled: boolean;
  linkedTransactionId: string | null;
};

async function normalizeAndValidate(
  db: AppDatabase,
  userId: string,
  input: TransactionInput,
): Promise<NormalizedTx> {
  const parsed = transactionInputSchema.parse(input);

  assertIntegerMinor(parsed.incomeAmountMinor);
  assertIntegerMinor(parsed.expenseAmountMinor);
  assertIntegerMinor(parsed.transferAmountMinor);

  const outflowAccountId = parsed.outflowAccountId?.trim() || null;
  const inflowAccountId = parsed.inflowAccountId?.trim() || null;
  const categoryId = parsed.categoryId?.trim() || null;
  const subcategoryId = parsed.subcategoryId?.trim() || null;
  const paymentModeId = parsed.paymentModeId?.trim() || null;
  const payeeId = parsed.payeeId?.trim() || null;
  const linkedTransactionId = parsed.linkedTransactionId?.trim() || null;
  const tagIds = [...new Set(parsed.tagIds ?? [])];

  // Account existence
  if (outflowAccountId) {
    const acct = await getAccount(db, userId, outflowAccountId);
    if (!acct) throw new Error('Outflow account not found.');
  }
  if (inflowAccountId) {
    const acct = await getAccount(db, userId, inflowAccountId);
    if (!acct) throw new Error('Inflow account not found.');
  }

  // Category kind + existence
  if (categoryId) {
    const cat = await getCategory(db, userId, categoryId);
    if (!cat) throw new Error('Category not found.');
    if (parsed.type === 'income' && cat.kind !== 'income') {
      throw new Error('Income requires an income category.');
    }
    if (parsed.type === 'expense' && cat.kind !== 'expense') {
      throw new Error('Expense requires an expense category.');
    }
  }

  // Subcategory parent match
  if (subcategoryId) {
    if (!categoryId) {
      throw new Error('Subcategory requires a category.');
    }
    const sub = await getSubcategory(db, userId, subcategoryId);
    if (!sub) throw new Error('Subcategory not found.');
    if (!subcategoryMatchesCategory(sub.categoryId, categoryId)) {
      throw new Error('Subcategory must belong to the selected category.');
    }
  }

  // Optional master FKs — soft check via existence when set
  if (paymentModeId) {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM payment_modes WHERE id = ? AND user_id = ?`,
      paymentModeId,
      userId,
    );
    if (!row) throw new Error('Payment mode not found.');
  }
  if (payeeId) {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM payees WHERE id = ? AND user_id = ?`,
      payeeId,
      userId,
    );
    if (!row) throw new Error('Payee not found.');
  }
  for (const tagId of tagIds) {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM tags WHERE id = ? AND user_id = ?`,
      tagId,
      userId,
    );
    if (!row) throw new Error('Tag not found.');
  }

  if (linkedTransactionId) {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM transactions WHERE id = ? AND user_id = ?`,
      linkedTransactionId,
      userId,
    );
    if (!row) throw new Error('Linked transaction not found.');
  }

  return {
    type: parsed.type,
    transactionDate: parsed.transactionDate,
    transactionTime: normalizeOptionalText(parsed.transactionTime ?? null),
    incomeAmountMinor: parsed.incomeAmountMinor,
    expenseAmountMinor: parsed.expenseAmountMinor,
    transferAmountMinor: parsed.transferAmountMinor,
    outflowAccountId,
    inflowAccountId,
    categoryId: parsed.type === 'transfer' ? null : categoryId,
    subcategoryId: parsed.type === 'transfer' ? null : subcategoryId,
    paymentModeId,
    payeeId,
    remarks: normalizeOptionalText(parsed.remarks ?? null),
    cashbackPercentBp: parsed.cashbackPercentBp ?? 0,
    tagIds,
    isReconciled: parsed.isReconciled ?? false,
    linkedTransactionId,
  };
}

async function replaceTags(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  tagIds: string[],
): Promise<void> {
  await db.runAsync(
    `DELETE FROM transaction_tags WHERE transaction_id = ? AND user_id = ?`,
    transactionId,
    userId,
  );
  for (const tagId of tagIds) {
    await db.runAsync(
      `INSERT INTO transaction_tags (transaction_id, tag_id, user_id)
       VALUES (?, ?, ?)`,
      transactionId,
      tagId,
      userId,
    );
  }
}

async function nextSortKeyForDate(
  db: AppDatabase,
  userId: string,
  transactionDate: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ m: number | null }>(
    `SELECT MAX(sort_key) AS m FROM transactions
     WHERE user_id = ? AND transaction_date = ?`,
    userId,
    transactionDate,
  );
  return (row?.m ?? 0) + 1;
}

/**
 * List transactions that touch an account (outflow or inflow), ordered for ledger.
 */
export async function listTransactionsForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT}
     WHERE user_id = ?
       AND (outflow_account_id = ? OR inflow_account_id = ?)
     ${TX_ORDER}`,
    userId,
    accountId,
    accountId,
  );
  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((r) => mapRow(r, tagMap.get(r.id) ?? []));
}

export async function getTransaction(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Transaction | null> {
  const row = await db.getFirstAsync<TxRow>(
    `${TX_SELECT} WHERE id = ? AND user_id = ?`,
    id,
    userId,
  );
  if (!row) return null;
  const tagIds = await loadTagIds(db, userId, id);
  return mapRow(row, tagIds);
}

export async function createTransaction(
  db: AppDatabase,
  userId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const data = await normalizeAndValidate(db, userId, input);
  const id = newId();
  const now = nowIso();

  return runDbWrite(async () => {
    let created: Transaction | null = null;

    await withDbTransaction(db, async () => {
      const profile = await db.getFirstAsync<{
        next_display_txn_seq: number;
      }>(
        `SELECT next_display_txn_seq FROM user_profile WHERE id = ?`,
        userId,
      );
      if (!profile) {
        throw new Error('Profile not found.');
      }

      const seq = profile.next_display_txn_seq;
      const displayId = formatDisplayTxnId(seq);
      const sortKey = await nextSortKeyForDate(
        db,
        userId,
        data.transactionDate,
      );

      await db.runAsync(
        `INSERT INTO transactions (
          id, user_id, display_id, transaction_date, transaction_time, sort_key,
          type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
          outflow_account_id, inflow_account_id, category_id, subcategory_id,
          payment_mode_id, payee_id, remarks, cashback_percent_bp,
          linked_transaction_id, is_reconciled, status, recurring_template_id,
          created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, 'manual', NULL,
          ?, ?
        )`,
        id,
        userId,
        displayId,
        data.transactionDate,
        data.transactionTime,
        sortKey,
        data.type,
        data.incomeAmountMinor,
        data.expenseAmountMinor,
        data.transferAmountMinor,
        data.outflowAccountId,
        data.inflowAccountId,
        data.categoryId,
        data.subcategoryId,
        data.paymentModeId,
        data.payeeId,
        data.remarks,
        data.cashbackPercentBp,
        data.linkedTransactionId,
        data.isReconciled ? 1 : 0,
        now,
        now,
      );

      await replaceTags(db, userId, id, data.tagIds);

      await db.runAsync(
        `UPDATE user_profile
         SET next_display_txn_seq = ?, updated_at = ?
         WHERE id = ?`,
        seq + 1,
        now,
        userId,
      );
    });

    created = await getTransaction(db, userId, id);
    if (!created) {
      throw new Error('Transaction was not saved. Please try again.');
    }
    return created;
  });
}

export async function updateTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const existing = await getTransaction(db, userId, transactionId);
  if (!existing) {
    throw new Error('Transaction not found.');
  }

  const data = await normalizeAndValidate(db, userId, input);
  const now = nowIso();

  // Keep sort_key unless date changed — then append on new date.
  let sortKey = existing.sortKey;
  if (data.transactionDate !== existing.transactionDate) {
    sortKey = await nextSortKeyForDate(db, userId, data.transactionDate);
  }

  return runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const result = await db.runAsync(
        `UPDATE transactions SET
          transaction_date = ?,
          transaction_time = ?,
          sort_key = ?,
          type = ?,
          income_amount_minor = ?,
          expense_amount_minor = ?,
          transfer_amount_minor = ?,
          outflow_account_id = ?,
          inflow_account_id = ?,
          category_id = ?,
          subcategory_id = ?,
          payment_mode_id = ?,
          payee_id = ?,
          remarks = ?,
          cashback_percent_bp = ?,
          linked_transaction_id = ?,
          is_reconciled = ?,
          updated_at = ?
         WHERE id = ? AND user_id = ?`,
        data.transactionDate,
        data.transactionTime,
        sortKey,
        data.type,
        data.incomeAmountMinor,
        data.expenseAmountMinor,
        data.transferAmountMinor,
        data.outflowAccountId,
        data.inflowAccountId,
        data.categoryId,
        data.subcategoryId,
        data.paymentModeId,
        data.payeeId,
        data.remarks,
        data.cashbackPercentBp,
        data.linkedTransactionId,
        data.isReconciled ? 1 : 0,
        now,
        transactionId,
        userId,
      );

      if (result.changes === 0) {
        throw new Error('Transaction not found.');
      }

      await replaceTags(db, userId, transactionId, data.tagIds);
    });

    const updated = await getTransaction(db, userId, transactionId);
    if (!updated) {
      throw new Error('Transaction was not saved. Please try again.');
    }
    return updated;
  });
}

/**
 * Hard-delete one transaction. Clears reverse refund links pointing at it.
 * Display id sequence is never reused.
 */
export async function deleteTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<void> {
  const existing = await getTransaction(db, userId, transactionId);
  if (!existing) {
    throw new Error('Transaction not found.');
  }

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const now = nowIso();
      // Prefer clear links on children (PRD §10.8.1)
      await db.runAsync(
        `UPDATE transactions
         SET linked_transaction_id = NULL, updated_at = ?
         WHERE user_id = ? AND linked_transaction_id = ?`,
        now,
        userId,
        transactionId,
      );

      const result = await db.runAsync(
        `DELETE FROM transactions WHERE id = ? AND user_id = ?`,
        transactionId,
        userId,
      );
      if (result.changes === 0) {
        throw new Error('Transaction not found.');
      }
    });
  });
}

export type AccountLedgerLine = Transaction & {
  balanceAfterMinor: number;
  deltaMinor: number;
  /** Category / subcategory display helpers for list UI */
  categoryName: string | null;
  subcategoryName: string | null;
  categoryIcon: string | null;
  subcategoryIcon: string | null;
  paymentModeName: string | null;
  payeeName: string | null;
  tagNames: string[];
  /**
   * Transfer only: the other account’s name for this ledger’s perspective.
   * Null for income/expense or if the other account is missing.
   */
  counterpartyAccountName: string | null;
};

export type AccountLedger = {
  account: Account;
  accountKind: AccountMoneyKind;
  lines: AccountLedgerLine[];
  currentBalanceMinor: number;
  openingBalanceMinor: number;
};

/**
 * Convenience deep helper: load opening + kind + rows → running balances
 * + display names so UI does not reassemble.
 */
export async function getAccountLedger(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<AccountLedger | null> {
  const account = await getAccount(db, userId, accountId);
  if (!account) return null;

  const txs = await listTransactionsForAccount(db, userId, accountId);
  const kind = accountMoneyKind(account.isCreditCard);
  const deltas = txs.map(transactionToLedgerDelta);
  const balance = computeRunningBalances(
    account.openingBalanceMinor,
    accountId,
    kind,
    deltas,
  );

  const balanceById = new Map(
    balance.lines.map((l: RunningBalanceLine) => [l.transactionId, l]),
  );

  // Batch master names for list density.
  const catIds = [
    ...new Set(txs.map((t) => t.categoryId).filter(Boolean) as string[]),
  ];
  const subIds = [
    ...new Set(txs.map((t) => t.subcategoryId).filter(Boolean) as string[]),
  ];
  const modeIds = [
    ...new Set(txs.map((t) => t.paymentModeId).filter(Boolean) as string[]),
  ];
  const payeeIds = [
    ...new Set(txs.map((t) => t.payeeId).filter(Boolean) as string[]),
  ];
  const allTagIds = [...new Set(txs.flatMap((t) => t.tagIds))];

  const catMap = new Map<
    string,
    { name: string; icon: string | null }
  >();
  for (const cid of catIds) {
    const c = await getCategory(db, userId, cid);
    if (c) catMap.set(cid, { name: c.name, icon: c.icon });
  }
  const subMap = new Map<
    string,
    { name: string; icon: string | null }
  >();
  for (const sid of subIds) {
    const s = await getSubcategory(db, userId, sid);
    if (s) subMap.set(sid, { name: s.name, icon: s.icon });
  }
  const modeMap = new Map<string, string>();
  for (const mid of modeIds) {
    const row = await db.getFirstAsync<{ name: string }>(
      `SELECT name FROM payment_modes WHERE id = ? AND user_id = ?`,
      mid,
      userId,
    );
    if (row) modeMap.set(mid, row.name);
  }
  const payeeMap = new Map<string, string>();
  for (const pid of payeeIds) {
    const row = await db.getFirstAsync<{ name: string }>(
      `SELECT name FROM payees WHERE id = ? AND user_id = ?`,
      pid,
      userId,
    );
    if (row) payeeMap.set(pid, row.name);
  }
  const tagNameMap = new Map<string, string>();
  for (const tid of allTagIds) {
    const row = await db.getFirstAsync<{ name: string }>(
      `SELECT name FROM tags WHERE id = ? AND user_id = ?`,
      tid,
      userId,
    );
    if (row) tagNameMap.set(tid, row.name);
  }

  const counterpartyIds = new Set<string>();
  for (const t of txs) {
    if (t.type !== 'transfer') continue;
    const other =
      t.outflowAccountId === accountId
        ? t.inflowAccountId
        : t.inflowAccountId === accountId
          ? t.outflowAccountId
          : null;
    if (other) counterpartyIds.add(other);
  }
  const accountNameMap = new Map<string, string>();
  for (const aid of counterpartyIds) {
    const a = await getAccount(db, userId, aid);
    if (a) accountNameMap.set(aid, a.name);
  }

  const lines: AccountLedgerLine[] = txs.map((t) => {
    const bl = balanceById.get(t.id);
    const cat = t.categoryId ? catMap.get(t.categoryId) : undefined;
    const sub = t.subcategoryId ? subMap.get(t.subcategoryId) : undefined;
    let counterpartyAccountName: string | null = null;
    if (t.type === 'transfer') {
      const otherId =
        t.outflowAccountId === accountId
          ? t.inflowAccountId
          : t.inflowAccountId === accountId
            ? t.outflowAccountId
            : null;
      counterpartyAccountName = otherId
        ? (accountNameMap.get(otherId) ?? null)
        : null;
    }
    return {
      ...t,
      balanceAfterMinor: bl?.balanceAfterMinor ?? account.openingBalanceMinor,
      deltaMinor: bl?.deltaMinor ?? 0,
      categoryName: cat?.name ?? null,
      subcategoryName: sub?.name ?? null,
      categoryIcon: cat?.icon ?? null,
      subcategoryIcon: sub?.icon ?? null,
      paymentModeName: t.paymentModeId
        ? (modeMap.get(t.paymentModeId) ?? null)
        : null,
      payeeName: t.payeeId ? (payeeMap.get(t.payeeId) ?? null) : null,
      tagNames: t.tagIds
        .map((id) => tagNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
      counterpartyAccountName,
    };
  });

  return {
    account,
    accountKind: kind,
    lines,
    currentBalanceMinor: balance.currentBalanceMinor,
    openingBalanceMinor: account.openingBalanceMinor,
  };
}

/**
 * Current balances for all non-archived accounts (Home / Settings cards).
 * Loads all user txs once, then runs domain engine per account.
 */
export async function listAccountCurrentBalances(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<Map<string, number>> {
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER}`,
    userId,
  );
  const allDeltas = rows.map((r) => transactionToLedgerDelta(mapRow(r)));

  const map = new Map<string, number>();
  for (const account of accounts) {
    const kind = accountMoneyKind(account.isCreditCard);
    const relevant = allDeltas.filter(
      (d) =>
        d.outflowAccountId === account.id || d.inflowAccountId === account.id,
    );
    const { currentBalanceMinor } = computeRunningBalances(
      account.openingBalanceMinor,
      account.id,
      kind,
      relevant,
    );
    map.set(account.id, currentBalanceMinor);
  }
  return map;
}

/** Signed amount for list display (domain delta for this account). */
export function displayAmountForAccount(
  tx: Pick<
    Transaction,
    | 'type'
    | 'incomeAmountMinor'
    | 'expenseAmountMinor'
    | 'transferAmountMinor'
    | 'outflowAccountId'
    | 'inflowAccountId'
  >,
  accountId: string,
  accountKind: AccountMoneyKind,
): number {
  const delta: LedgerDeltaInput = {
    id: '_',
    transactionDate: '1970-01-01',
    transactionTime: null,
    sortKey: 0,
    createdAt: '',
    type: tx.type,
    incomeAmountMinor: tx.incomeAmountMinor,
    expenseAmountMinor: tx.expenseAmountMinor,
    transferAmountMinor: tx.transferAmountMinor,
    outflowAccountId: tx.outflowAccountId,
    inflowAccountId: tx.inflowAccountId,
  };
  return signedDeltaForAccount(delta, accountId, accountKind);
}
