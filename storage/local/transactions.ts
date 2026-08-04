/**
 * Transactions storage (PRD §10, §27.11).
 * Deep module: CRUD, T-id sequence, tags join, ledger with domain balances.
 * Callers never invent balance math or display ids.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import { subcategoryMatchesCategory } from '@/domain/masters';
import {
  assertIntegerMinor,
  balanceAfterTransactionMinor,
  computeRunningBalances,
  signedDeltaForAccount,
  type LedgerDeltaInput,
  type RunningBalanceLine,
} from '@/domain/money';
import {
  TRANSACTION_TYPES,
  collectTransactionInputRuleIssues,
  assertCategoryKindForTransactionType,
  assertSubcategoryRequiresCategory,
  globalListAccountPresentation,
  globalListSignedAmountMinor,
  matchesTransactionLinkSearch,
  transactionPrimaryAmountMinor,
  type TransactionLinkSearchRow,
  type TransactionType,
} from '@/domain/transactions';

import { getAccount, type Account } from './accounts';
import { readAccountLedgerMemoryCache } from './accountLedgerMemoryCache';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import {
  listAttachmentStorageKeysForTransaction,
  listTransactionIdsWithAttachments,
  purgeAttachmentBytesByKeys,
} from './attachments';
import { getCategory } from './categories';
import type { AppDatabase } from './db';
import { listLinkParticipantIds } from './linkParticipants';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import {
  loadAccountMetaMap,
  loadCategoryNameIconMap,
  loadPayeeNameMap,
  loadPaymentModeNameMap,
  loadSubcategoryNameIconMap,
  loadTagNameMap,
} from './masterLookups';
import { normalizeOptionalText } from './normalizeOptionalText';
import { clearSmsFingerprintsForTransaction } from './smsHelper';
import { getSubcategory } from './subcategories';

export type { TransactionType } from '@/domain/transactions';
export type { TransactionLinkSearchRow } from '@/domain/transactions';
export type TransactionStatus = 'manual' | 'recurring' | 'sms' | 'excel_import';

/** UI label for stored status (ticket 09: Excel Import). */
export function transactionStatusLabel(status: TransactionStatus): string {
  switch (status) {
    case 'excel_import':
      return 'Excel Import';
    case 'recurring':
      return 'Recurring';
    case 'sms':
      return 'SMS';
    default:
      return 'Manual';
  }
}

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
  /** Full SMS text while attached; null when none or detached. */
  smsBody: string | null;
  recurringTemplateId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Tag ids in master sort_order when loaded. */
  tagIds: string[];
};

/** Create/update payload after UI converted display → minor / ISO. */
export const transactionInputSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES),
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
    for (const message of collectTransactionInputRuleIssues(data)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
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
  sms_body: string | null;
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
    smsBody: row.sms_body ?? null,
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
         linked_transaction_id, is_reconciled, status, sms_body, recurring_template_id,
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
    assertCategoryKindForTransactionType(parsed.type, cat.kind);
  }

  // Subcategory parent match
  assertSubcategoryRequiresCategory(subcategoryId, categoryId);
  if (subcategoryId) {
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

/** Max candidates loaded before domain text filter (§10.8 search). */
const LINK_SEARCH_POOL = 250;

const TX_ORDER_RECENT = `
  ORDER BY transaction_date DESC,
           sort_key DESC,
           created_at DESC
`;

/**
 * Children that link to this original (reverse query §10.8.1).
 */
export async function listLinkedChildren(
  db: AppDatabase,
  userId: string,
  originalId: string,
): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT}
     WHERE user_id = ? AND linked_transaction_id = ?
     ${TX_ORDER}`,
    userId,
    originalId,
  );
  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((r) => mapRow(r, tagMap.get(r.id) ?? []));
}

async function enrichLinkSearchRows(
  db: AppDatabase,
  userId: string,
  rows: TxRow[],
): Promise<TransactionLinkSearchRow[]> {
  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );

  const modeIds = [
    ...new Set(rows.map((r) => r.payment_mode_id).filter(Boolean) as string[]),
  ];
  const payeeIds = [
    ...new Set(rows.map((r) => r.payee_id).filter(Boolean) as string[]),
  ];
  const allTagIds = [...new Set(rows.flatMap((r) => tagMap.get(r.id) ?? []))];

  const [modeMap, payeeMap, tagNameMap] = await Promise.all([
    loadPaymentModeNameMap(db, userId, modeIds),
    loadPayeeNameMap(db, userId, payeeIds),
    loadTagNameMap(db, userId, allTagIds),
  ]);

  return rows.map((row) => {
    const tagIds = tagMap.get(row.id) ?? [];
    const mapped = mapRow(row, tagIds);
    const amountMinor = transactionPrimaryAmountMinor({
      type: mapped.type,
      incomeAmountMinor: mapped.incomeAmountMinor,
      expenseAmountMinor: mapped.expenseAmountMinor,
      transferAmountMinor: mapped.transferAmountMinor,
    });
    return {
      id: mapped.id,
      displayId: mapped.displayId,
      transactionDate: mapped.transactionDate,
      type: mapped.type,
      remarks: mapped.remarks,
      amountMinor,
      paymentModeName: mapped.paymentModeId
        ? (modeMap.get(mapped.paymentModeId) ?? null)
        : null,
      payeeName: mapped.payeeId ? (payeeMap.get(mapped.payeeId) ?? null) : null,
      tagNames: tagIds
        .map((id) => tagNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
    };
  });
}

/**
 * Search pool for refund link picker (§10.8). Keeps form draft in UI;
 * storage returns filtered candidates only.
 */
export async function searchTransactionsForLink(
  db: AppDatabase,
  userId: string,
  options: { query?: string; excludeId?: string } = {},
): Promise<TransactionLinkSearchRow[]> {
  const { query = '', excludeId } = options;
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER_RECENT} LIMIT ?`,
    userId,
    LINK_SEARCH_POOL,
  );
  const filteredRows = excludeId
    ? rows.filter((r) => r.id !== excludeId)
    : rows;
  const enriched = await enrichLinkSearchRows(db, userId, filteredRows);
  if (!query.trim()) return enriched;
  return enriched.filter((row) => matchesTransactionLinkSearch(row, query));
}

export type CreateTransactionOptions = {
  /** Default `manual`. Recurring posts use `recurring` + template id. */
  status?: TransactionStatus;
  recurringTemplateId?: string | null;
  /** Full SMS body when status is `sms`. */
  smsBody?: string | null;
};

export async function createTransaction(
  db: AppDatabase,
  userId: string,
  input: TransactionInput,
  options: CreateTransactionOptions = {},
): Promise<Transaction> {
  const data = await normalizeAndValidate(db, userId, input);
  const id = newId();
  const now = nowIso();
  const status: TransactionStatus = options.status ?? 'manual';
  const recurringTemplateId =
    status === 'recurring'
      ? (options.recurringTemplateId?.trim() || null)
      : null;
  const smsBody =
    status === 'sms' ? (options.smsBody?.trim() || null) : null;
  if (status === 'recurring' && !recurringTemplateId) {
    throw new Error('Recurring posts require a template id.');
  }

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
          linked_transaction_id, is_reconciled, status, sms_body, recurring_template_id,
          created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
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
        status,
        smsBody,
        recurringTemplateId,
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
    invalidatePaintsForAccounts(userId, [
      created.outflowAccountId,
      created.inflowAccountId,
    ]);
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

  return runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      // Allocate inside the write txn so concurrent date-moves cannot share MAX+1.
      let sortKey = existing.sortKey;
      if (data.transactionDate !== existing.transactionDate) {
        sortKey = await nextSortKeyForDate(db, userId, data.transactionDate);
      }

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
    invalidatePaintsForAccounts(userId, [
      existing.outflowAccountId,
      existing.inflowAccountId,
      updated.outflowAccountId,
      updated.inflowAccountId,
    ]);
    return updated;
  });
}

/**
 * Detail-screen quick toggle: only `is_reconciled` (+ `updated_at`).
 * Avoids full update validation when the rest of the form is read-only.
 */
export async function setTransactionReconciled(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  isReconciled: boolean,
): Promise<Transaction> {
  const existing = await getTransaction(db, userId, transactionId);
  if (!existing) {
    throw new Error('Transaction not found.');
  }
  if (existing.isReconciled === isReconciled) {
    return existing;
  }

  const now = nowIso();
  return runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE transactions SET is_reconciled = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      isReconciled ? 1 : 0,
      now,
      transactionId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Transaction not found.');
    }

    const updated = await getTransaction(db, userId, transactionId);
    if (!updated) {
      throw new Error('Transaction was not saved. Please try again.');
    }
    invalidatePaintsForAccounts(userId, [
      existing.outflowAccountId,
      existing.inflowAccountId,
    ]);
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

  // List keys first; CASCADE removes rows with the txn; then delete bytes.
  // Deleting files before a failed DELETE would leave metadata without bytes.
  const attachmentKeys = await listAttachmentStorageKeysForTransaction(
    db,
    userId,
    transactionId,
  );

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

      // Before txn DELETE (FK SET NULL) — free SMS so it can reappear.
      await clearSmsFingerprintsForTransaction(db, userId, transactionId);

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

  await purgeAttachmentBytesByKeys(attachmentKeys);

  invalidatePaintsForAccounts(userId, [
    existing.outflowAccountId,
    existing.inflowAccountId,
  ]);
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
   * Transfer only: the other account for this ledger’s perspective.
   * Null for income/expense or if the other account is missing.
   */
  counterpartyAccountName: string | null;
  counterpartyAccountIcon: string | null;
  counterpartyAccountType: string | null;
  /** True when this row is a link child or a parent with children. */
  isLinked: boolean;
  /** True when the txn has at least one file attachment row. */
  hasAttachment: boolean;
};

export type AccountLedger = {
  account: Account;
  lines: AccountLedgerLine[];
  currentBalanceMinor: number;
  openingBalanceMinor: number;
};

/**
 * Prefer in-memory account ledger paint (already on Home/ledger path).
 * Null = cache miss or line not present — caller falls back to SQLite.
 */
function balanceAfterFromLedgerPaintCache(
  userId: string,
  accountId: string,
  transactionId: string,
): number | null {
  const paint = readAccountLedgerMemoryCache(userId, accountId);
  if (!paint) return null;
  const line = paint.ledger.lines.find((l) => l.id === transactionId);
  return line?.balanceAfterMinor ?? null;
}

async function listMoneyDeltasForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<LedgerDeltaInput[]> {
  const rows = await db.getAllAsync<TxMoneyRow>(
    `${TX_MONEY_SELECT}
     WHERE user_id = ?
       AND (outflow_account_id = ? OR inflow_account_id = ?)
     ${TX_ORDER}`,
    userId,
    accountId,
    accountId,
  );
  return rows.map(moneyRowToDelta);
}

/**
 * Balance of one account after a specific transaction line (ledger order).
 * Cache → slim money columns + early-exit walk. No tags / master names.
 */
export async function getBalanceAfterForAccountTransaction(
  db: AppDatabase,
  userId: string,
  accountId: string,
  transactionId: string,
  openingBalanceMinor?: number,
): Promise<number | null> {
  const cached = balanceAfterFromLedgerPaintCache(
    userId,
    accountId,
    transactionId,
  );
  if (cached != null) return cached;

  let opening = openingBalanceMinor;
  if (opening === undefined) {
    const account = await getAccount(db, userId, accountId);
    if (!account) return null;
    opening = account.openingBalanceMinor;
  }

  const deltas = await listMoneyDeltasForAccount(db, userId, accountId);
  return balanceAfterTransactionMinor(
    opening,
    accountId,
    deltas,
    transactionId,
  );
}

/** Detail hero: primary (Account / From) + optional transfer To. */
export type TransactionDetailRunningBalances = {
  primaryBalanceAfterMinor: number | null;
  transferToBalanceAfterMinor: number | null;
};

/**
 * Running balances for transaction detail (one SQLite path per missing cache).
 * Failures resolve to null so detail UI can still paint.
 */
export async function getTransactionDetailRunningBalances(
  db: AppDatabase,
  userId: string,
  tx: Pick<
    Transaction,
    'id' | 'type' | 'outflowAccountId' | 'inflowAccountId'
  >,
  options?: {
    /** Opening already loaded for primary / From (skip extra getAccount). */
    primaryOpeningMinor?: number | null;
    /** Opening already loaded for transfer To. */
    transferToOpeningMinor?: number | null;
  },
): Promise<TransactionDetailRunningBalances> {
  const primaryAccountId =
    tx.type === 'income' ? tx.inflowAccountId : tx.outflowAccountId;
  const transferToAccountId =
    tx.type === 'transfer' ? tx.inflowAccountId : null;

  async function one(
    accountId: string | null | undefined,
    opening: number | null | undefined,
  ): Promise<number | null> {
    if (!accountId) return null;
    try {
      return await getBalanceAfterForAccountTransaction(
        db,
        userId,
        accountId,
        tx.id,
        opening ?? undefined,
      );
    } catch {
      return null;
    }
  }

  const [primaryBalanceAfterMinor, transferToBalanceAfterMinor] =
    await Promise.all([
      one(primaryAccountId, options?.primaryOpeningMinor),
      one(transferToAccountId, options?.transferToOpeningMinor),
    ]);

  return { primaryBalanceAfterMinor, transferToBalanceAfterMinor };
}

/**
 * Convenience deep helper: load opening + rows → running balances
 * + display names so UI does not reassemble.
 * One cash-flow path for every account type (bank, card, …).
 */
export async function getAccountLedger(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<AccountLedger | null> {
  const account = await getAccount(db, userId, accountId);
  if (!account) return null;

  const txs = await listTransactionsForAccount(db, userId, accountId);
  const deltas = txs.map(transactionToLedgerDelta);
  const balance = computeRunningBalances(
    account.openingBalanceMinor,
    accountId,
    deltas,
  );

  const balanceById = new Map(
    balance.lines.map((l: RunningBalanceLine) => [l.transactionId, l]),
  );

  // Batch master names (one IN query each — not per-id N+1).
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

  /** Other leg of each transfer — name + icon for “From/To Federal” cards. */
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

  const [catMap, subMap, modeMap, payeeMap, tagNameMap, counterpartyMetaMap, linkIds, attachmentTxnIds] =
    await Promise.all([
      loadCategoryNameIconMap(db, userId, catIds),
      loadSubcategoryNameIconMap(db, userId, subIds),
      loadPaymentModeNameMap(db, userId, modeIds),
      loadPayeeNameMap(db, userId, payeeIds),
      loadTagNameMap(db, userId, allTagIds),
      loadAccountMetaMap(db, userId, [...counterpartyIds]),
      listLinkParticipantIds(db, userId),
      listTransactionIdsWithAttachments(db, userId),
    ]);

  const lines: AccountLedgerLine[] = txs.map((t) => {
    const bl = balanceById.get(t.id);
    const cat = t.categoryId ? catMap.get(t.categoryId) : undefined;
    const sub = t.subcategoryId ? subMap.get(t.subcategoryId) : undefined;
    let counterpartyAccountName: string | null = null;
    let counterpartyAccountIcon: string | null = null;
    let counterpartyAccountType: string | null = null;
    if (t.type === 'transfer') {
      const otherId =
        t.outflowAccountId === accountId
          ? t.inflowAccountId
          : t.inflowAccountId === accountId
            ? t.outflowAccountId
            : null;
      const other = otherId ? counterpartyMetaMap.get(otherId) : undefined;
      counterpartyAccountName = other?.name ?? null;
      counterpartyAccountIcon = other?.icon ?? null;
      counterpartyAccountType = other?.type ?? null;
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
      counterpartyAccountIcon,
      counterpartyAccountType,
      isLinked: linkIds.has(t.id),
      hasAttachment: attachmentTxnIds.has(t.id),
    };
  });

  return {
    account,
    lines,
    currentBalanceMinor: balance.currentBalanceMinor,
    openingBalanceMinor: account.openingBalanceMinor,
  };
}

/** One account’s signed line for Home period I/E/T aggregation. */
export type AccountPeriodStatLine = {
  accountId: string;
  type: TransactionType;
  deltaMinor: number;
  transactionDate: string;
};

export type HomeAccountMoneyData = {
  balancesById: Map<string, number>;
  periodStatLines: AccountPeriodStatLine[];
  /** Newest ledger line’s date per account (same pass as balances). */
  lastTxnDateById: Map<string, string>;
  /** Whether that newest line is reconciled (Home Last-txn green). */
  lastTxnReconciledById: Map<string, boolean>;
};

type AccountMoneyNeeds = {
  balances: boolean;
  periodLines: boolean;
  lastDates: boolean;
};

/**
 * Slim columns for money aggregates (balances / period / last-date).
 * Omits tags, sms_body, masters FKs unused by Home/Settings balance math.
 */
const TX_MONEY_SELECT = `
  SELECT id, transaction_date, transaction_time, sort_key, created_at,
         type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
         outflow_account_id, inflow_account_id, is_reconciled
  FROM transactions
`;

type TxMoneyRow = {
  id: string;
  transaction_date: string;
  transaction_time: string | null;
  sort_key: number;
  created_at: string;
  type: TransactionType;
  income_amount_minor: number;
  expense_amount_minor: number;
  transfer_amount_minor: number;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  is_reconciled: number;
};

function moneyRowToDelta(row: TxMoneyRow): LedgerDeltaInput {
  return {
    id: row.id,
    transactionDate: row.transaction_date,
    transactionTime: row.transaction_time,
    sortKey: row.sort_key,
    createdAt: row.created_at,
    type: row.type,
    incomeAmountMinor: row.income_amount_minor,
    expenseAmountMinor: row.expense_amount_minor,
    transferAmountMinor: row.transfer_amount_minor,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
  };
}

async function loadUserMoneyRows(
  db: AppDatabase,
  userId: string,
): Promise<TxMoneyRow[]> {
  return db.getAllAsync<TxMoneyRow>(
    `${TX_MONEY_SELECT} WHERE user_id = ? ${TX_ORDER}`,
    userId,
  );
}

/**
 * Walk user txs once. Callers request only what they need so Settings
 * balance cards do not allocate period lines, and vice versa.
 */
function aggregateAccountMoneyFromRows(
  rows: TxMoneyRow[],
  accounts: Account[],
  needs: AccountMoneyNeeds,
): HomeAccountMoneyData {
  const balancesById = new Map<string, number>();
  const periodStatLines: AccountPeriodStatLine[] = [];
  const lastTxnDateById = new Map<string, string>();
  const lastTxnReconciledById = new Map<string, boolean>();

  if (accounts.length === 0) {
    return {
      balancesById,
      periodStatLines,
      lastTxnDateById,
      lastTxnReconciledById,
    };
  }

  const byId = new Map(accounts.map((a) => [a.id, a]));
  /** Ledger-order deltas per account — only when balances are requested. */
  const deltasByAccount = needs.balances
    ? new Map<string, LedgerDeltaInput[]>()
    : null;

  for (const row of rows) {
    const delta = moneyRowToDelta(row);
    const seen = new Set<string>();
    for (const accountId of [delta.outflowAccountId, delta.inflowAccountId]) {
      if (!accountId || seen.has(accountId)) continue;
      seen.add(accountId);
      const account = byId.get(accountId);
      if (!account) continue;

      if (deltasByAccount) {
        let bucket = deltasByAccount.get(accountId);
        if (!bucket) {
          bucket = [];
          deltasByAccount.set(accountId, bucket);
        }
        bucket.push(delta);
      }

      if (needs.periodLines) {
        periodStatLines.push({
          accountId,
          type: delta.type,
          deltaMinor: signedDeltaForAccount(delta, accountId),
          transactionDate: delta.transactionDate,
        });
      }

      if (needs.lastDates) {
        // Rows are TX_ORDER ASC — last write per account is the newest line
        // (date + time + sort_key + created_at), not max(date) alone.
        lastTxnDateById.set(accountId, delta.transactionDate);
        lastTxnReconciledById.set(accountId, row.is_reconciled === 1);
      }
    }
  }

  if (deltasByAccount) {
    for (const account of accounts) {
      const relevant = deltasByAccount.get(account.id) ?? [];
      const { currentBalanceMinor } = computeRunningBalances(
        account.openingBalanceMinor,
        account.id,
        relevant,
      );
      balancesById.set(account.id, currentBalanceMinor);
    }
  }

  return {
    balancesById,
    periodStatLines,
    lastTxnDateById,
    lastTxnReconciledById,
  };
}

/**
 * Single SQLite read → current balances + period stat lines (Home).
 */
export async function listHomeAccountMoneyData(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<HomeAccountMoneyData> {
  if (accounts.length === 0) {
    return {
      balancesById: new Map(),
      periodStatLines: [],
      lastTxnDateById: new Map(),
      lastTxnReconciledById: new Map(),
    };
  }
  const rows = await loadUserMoneyRows(db, userId);
  return aggregateAccountMoneyFromRows(rows, accounts, {
    balances: true,
    periodLines: true,
    lastDates: true,
  });
}

/**
 * Current balances only (Settings account cards). Skips period-line work.
 */
export async function listAccountCurrentBalances(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<Map<string, number>> {
  if (accounts.length === 0) return new Map();
  const rows = await loadUserMoneyRows(db, userId);
  return aggregateAccountMoneyFromRows(rows, accounts, {
    balances: true,
    periodLines: false,
    lastDates: false,
  }).balancesById;
}

/**
 * Settings accounts: balances + last txn date in one full-user scan
 * (drops separate listLastTransactionDates pass).
 */
export async function listAccountBalancesAndLastDates(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<{
  balancesById: Map<string, number>;
  lastTxnDateById: Map<string, string>;
}> {
  if (accounts.length === 0) {
    return { balancesById: new Map(), lastTxnDateById: new Map() };
  }
  const rows = await loadUserMoneyRows(db, userId);
  const money = aggregateAccountMoneyFromRows(rows, accounts, {
    balances: true,
    periodLines: false,
    lastDates: true,
  });
  return {
    balancesById: money.balancesById,
    lastTxnDateById: money.lastTxnDateById,
  };
}

/**
 * Global recent list row (Transactions tab) — ledger presentation fields
 * plus account identity (list is multi-account).
 */
export type GlobalRecentTransaction = Transaction & {
  /** Primary signed amount for the txn type (not account-running-balance). */
  amountMinor: number;
  categoryName: string | null;
  subcategoryName: string | null;
  categoryIcon: string | null;
  subcategoryIcon: string | null;
  paymentModeName: string | null;
  payeeName: string | null;
  tagNames: string[];
  /**
   * Account context for the row:
   * - income/expense: primary account name
   * - transfer: "From A → To B"
   */
  accountLabel: string;
  /** Primary / from-account icon (raw); UI resolves emoji. */
  accountIcon: string | null;
  /** Primary / from-account type name for emoji fallback. */
  accountType: string | null;
  /** Transfer to-account icon; null for income/expense. */
  accountToIcon: string | null;
  /** Transfer to-account type; null for income/expense. */
  accountToType: string | null;
  /** Primary account id for navigation context (outflow for expense/transfer). */
  primaryAccountId: string | null;
  /** Outflow account name (transfers + expenses). */
  outflowAccountName: string | null;
  /** Inflow account name (transfers + income). */
  inflowAccountName: string | null;
  /** True when this row is a link child or a parent with children. */
  isLinked: boolean;
  /** True when the txn has at least one file attachment row. */
  hasAttachment: boolean;
};

const GLOBAL_RECENT_DEFAULT_LIMIT = 50;

/**
 * All transactions for a user (export / bulk). Chronological ledger order.
 * Includes reconciled rows; caller enriches names as needed.
 */
export async function listAllTransactions(
  db: AppDatabase,
  userId: string,
): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER}`,
    userId,
  );
  if (rows.length === 0) return [];
  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((r) => mapRow(r, tagMap.get(r.id) ?? []));
}

/**
 * Slim rows for SMS possible-duplicate compare (PRD §6.7).
 * Only columns needed for date + abs(amount) + accounts — no tags / masters.
 * `startDateIso` inclusive (use last 90 days to match SMS full-rescan window).
 */
export async function listTransactionsForSmsDuplicateCheck(
  db: AppDatabase,
  userId: string,
  startDateIso: string,
): Promise<
  Pick<
    Transaction,
    | 'transactionDate'
    | 'type'
    | 'incomeAmountMinor'
    | 'expenseAmountMinor'
    | 'transferAmountMinor'
    | 'outflowAccountId'
    | 'inflowAccountId'
  >[]
> {
  const rows = await db.getAllAsync<{
    transaction_date: string;
    type: TransactionType;
    income_amount_minor: number;
    expense_amount_minor: number;
    transfer_amount_minor: number;
    outflow_account_id: string | null;
    inflow_account_id: string | null;
  }>(
    `SELECT transaction_date, type,
            income_amount_minor, expense_amount_minor, transfer_amount_minor,
            outflow_account_id, inflow_account_id
     FROM transactions
     WHERE user_id = ?
       AND transaction_date >= ?
     ORDER BY transaction_date ASC`,
    userId,
    startDateIso,
  );
  return rows.map((r) => ({
    transactionDate: r.transaction_date,
    type: r.type,
    incomeAmountMinor: r.income_amount_minor,
    expenseAmountMinor: r.expense_amount_minor,
    transferAmountMinor: r.transfer_amount_minor,
    outflowAccountId: r.outflow_account_id,
    inflowAccountId: r.inflow_account_id,
  }));
}

/** Count of transaction rows (freemium remaining-creates / ticket 12). */
export async function countUserTransactions(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM transactions WHERE user_id = ?`,
    userId,
  );
  return row?.n ?? 0;
}

/**
 * Resolve `T-######` display id → internal id (Excel linked column).
 */
export async function getTransactionIdByDisplayId(
  db: AppDatabase,
  userId: string,
  displayId: string,
): Promise<string | null> {
  const trimmed = displayId.trim();
  if (!trimmed) return null;
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM transactions WHERE user_id = ? AND display_id = ?`,
    userId,
    trimmed,
  );
  return row?.id ?? null;
}

/**
 * Distinct past remarks for Notes suggestions (same account + category).
 *
 * Full history for that pair (not “last N txns”). Leading/trailing spaces are
 * stripped; case-insensitive text is one option:
 *   "ice cream" / " ice cream" / "ice cream " / "   ice cream    " → one row.
 * SQLite groups first so 20k repeated notes stay cheap. Newest-first for
 * ranking tie-breaks. UI cap: filterNoteSuggestions (top 10 best matches).
 */
export async function listDistinctRemarksForAccountAndCategory(
  db: AppDatabase,
  userId: string,
  accountId: string,
  categoryId: string,
): Promise<string[]> {
  // Index: idx_transactions_user_category (user_id, category_id).
  // trim() so the stored casing we return is already free of lead/trail space.
  const rows = await db.getAllAsync<{ remarks: string }>(
    `SELECT trim(remarks) AS remarks
     FROM transactions
     WHERE user_id = ?
       AND category_id = ?
       AND remarks IS NOT NULL
       AND trim(remarks) != ''
       AND (outflow_account_id = ? OR inflow_account_id = ?)
     GROUP BY lower(trim(remarks))
     ORDER BY MAX(updated_at) DESC`,
    userId,
    categoryId,
    accountId,
    accountId,
  );
  // JS trim + case key: belt-and-suspenders if SQLite trim differs on whitespace.
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of rows) {
    const text = row.remarks.trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

/**
 * Enrich raw transactions with the same masters/account labels as the
 * global Transactions list (detail linked cards, etc.).
 */
export async function enrichTransactionsAsGlobalRecent(
  db: AppDatabase,
  userId: string,
  transactions: Transaction[],
): Promise<GlobalRecentTransaction[]> {
  if (transactions.length === 0) return [];

  const accountIds = new Set<string>();
  const catIds = new Set<string>();
  const subIds = new Set<string>();
  const modeIds = new Set<string>();
  const payeeIds = new Set<string>();
  const allTagIds = new Set<string>();
  for (const tx of transactions) {
    if (tx.outflowAccountId) accountIds.add(tx.outflowAccountId);
    if (tx.inflowAccountId) accountIds.add(tx.inflowAccountId);
    if (tx.categoryId) catIds.add(tx.categoryId);
    if (tx.subcategoryId) subIds.add(tx.subcategoryId);
    if (tx.paymentModeId) modeIds.add(tx.paymentModeId);
    if (tx.payeeId) payeeIds.add(tx.payeeId);
    for (const tid of tx.tagIds) allTagIds.add(tid);
  }

  const [
    accountMetaMap,
    catMap,
    subMap,
    modeMap,
    payeeMap,
    tagNameMap,
    linkIds,
    attachmentTxnIds,
  ] = await Promise.all([
    loadAccountMetaMap(db, userId, [...accountIds]),
    loadCategoryNameIconMap(db, userId, [...catIds]),
    loadSubcategoryNameIconMap(db, userId, [...subIds]),
    loadPaymentModeNameMap(db, userId, [...modeIds]),
    loadPayeeNameMap(db, userId, [...payeeIds]),
    loadTagNameMap(db, userId, [...allTagIds]),
    listLinkParticipantIds(db, userId),
    listTransactionIdsWithAttachments(db, userId),
  ]);

  return transactions.map((tx) => {
    const amountMinor = globalListSignedAmountMinor(tx);
    const cat = tx.categoryId ? catMap.get(tx.categoryId) : undefined;
    const sub = tx.subcategoryId ? subMap.get(tx.subcategoryId) : undefined;
    const outflowMeta = tx.outflowAccountId
      ? accountMetaMap.get(tx.outflowAccountId)
      : undefined;
    const inflowMeta = tx.inflowAccountId
      ? accountMetaMap.get(tx.inflowAccountId)
      : undefined;
    const accounts = globalListAccountPresentation(
      tx.type,
      tx.outflowAccountId,
      tx.inflowAccountId,
      outflowMeta,
      inflowMeta,
    );

    return {
      ...tx,
      amountMinor,
      categoryName: cat?.name ?? null,
      subcategoryName: sub?.name ?? null,
      categoryIcon: cat?.icon ?? null,
      subcategoryIcon: sub?.icon ?? null,
      paymentModeName: tx.paymentModeId
        ? (modeMap.get(tx.paymentModeId) ?? null)
        : null,
      payeeName: tx.payeeId ? (payeeMap.get(tx.payeeId) ?? null) : null,
      tagNames: tx.tagIds
        .map((id) => tagNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
      ...accounts,
      isLinked: linkIds.has(tx.id),
      hasAttachment: attachmentTxnIds.has(tx.id),
    };
  });
}

/**
 * Recent transactions across all accounts (Transactions tab).
 * Reverse-chronological; optional limit with “load more” in UI.
 * Cap stays at 200 — browse paging, not search (see {@link listTransactionsForSearch}).
 */
export async function listGlobalRecentTransactions(
  db: AppDatabase,
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<GlobalRecentTransaction[]> {
  const limit = Math.max(1, Math.min(options.limit ?? GLOBAL_RECENT_DEFAULT_LIMIT, 200));
  const offset = Math.max(0, options.offset ?? 0);

  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER_RECENT} LIMIT ? OFFSET ?`,
    userId,
    limit,
    offset,
  );
  if (rows.length === 0) return [];

  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );
  const transactions = rows.map((row) => mapRow(row, tagMap.get(row.id) ?? []));
  return enrichTransactionsAsGlobalRecent(db, userId, transactions);
}

/**
 * Documented search pool size. UI and storage must use the same constant —
 * no silent clamp below what the search screen requests.
 */
export const TRANSACTION_SEARCH_POOL_LIMIT = 400;

/** Clamp a requested search pool size to the documented max (min 1). */
export function resolveSearchPoolLimit(requested?: number): number {
  if (requested == null) return TRANSACTION_SEARCH_POOL_LIMIT;
  return Math.max(1, Math.min(requested, TRANSACTION_SEARCH_POOL_LIMIT));
}

/**
 * Search / filter pool (Home, Global, account doorway, link mode).
 * Global: newest N rows (aligned with {@link TRANSACTION_SEARCH_POOL_LIMIT}).
 * Account-scoped: full history for that account (not global-recent ∩ filter).
 */
export async function listTransactionsForSearch(
  db: AppDatabase,
  userId: string,
  options: { accountId?: string; limit?: number } = {},
): Promise<GlobalRecentTransaction[]> {
  const accountId = options.accountId?.trim() || undefined;

  if (accountId) {
    const accountTxs = await listTransactionsForAccount(db, userId, accountId);
    // listTransactionsForAccount is chronological; search UI expects newest first.
    const newestFirst = [...accountTxs].reverse();
    return enrichTransactionsAsGlobalRecent(db, userId, newestFirst);
  }

  const limit = resolveSearchPoolLimit(options.limit);
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER_RECENT} LIMIT ?`,
    userId,
    limit,
  );
  if (rows.length === 0) return [];

  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    rows.map((r) => r.id),
  );
  const transactions = rows.map((row) => mapRow(row, tagMap.get(row.id) ?? []));
  return enrichTransactionsAsGlobalRecent(db, userId, transactions);
}

/**
 * Period I/E/T lines only. Skips running-balance work.
 * Prefer {@link listHomeAccountMoneyData} when balances are needed too.
 * UI filters by selected period ISO range.
 */
export async function listAccountPeriodStatLines(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<AccountPeriodStatLine[]> {
  if (accounts.length === 0) return [];
  const rows = await loadUserMoneyRows(db, userId);
  return aggregateAccountMoneyFromRows(rows, accounts, {
    balances: false,
    periodLines: true,
    lastDates: false,
  }).periodStatLines;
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
  return signedDeltaForAccount(delta, accountId);
}
