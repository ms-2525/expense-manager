/**
 * Transaction CRUD, tags join, basic reads, T-id sequence helpers.
 */

import {
  ARCHIVED_ACCOUNT_CLOSED_MESSAGE,
  transactionTouchesArchivedAccount,
} from '@/domain/accounts';
import { subcategoryMatchesCategory } from '@/domain/masters';
import { assertIntegerMinor, storedCashbackColumns } from '@/domain/money';
import {
  assertCategoryKindForTransactionType,
  assertSubcategoryRequiresCategory,
  type TransactionType,
} from '@/domain/transactions';
import {
  primaryAccountIdForRewardStamp,
  stampedRewardPointValuePaise,
} from '@/features/rewardConversion';

import { getAccount } from './accounts';
import {
  listAttachmentStorageKeysForTransaction,
  purgeAttachmentBytesByKeys,
} from './attachments';
import { getCategory } from './categories';
import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { normalizeOptionalText } from './normalizeOptionalText';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import {
  clearSmsFingerprintAdded,
  clearSmsFingerprintsForTransaction,
  upsertSmsFingerprintAddedInWrite,
} from './smsHelper';
import { getSubcategory } from './subcategories';
import {
  formatDisplayTxnId,
  mapRow,
  transactionInputSchema,
  TX_ORDER,
  TX_SELECT,
  type Transaction,
  type TransactionInput,
  type TransactionStatus,
  type TxRow,
} from './transactionTypes';

export async function loadTagIds(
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

export async function loadTagIdsForMany(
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
  cashbackPercentBp: number | null;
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

  // Account existence + closed pot
  if (outflowAccountId) {
    const acct = await getAccount(db, userId, outflowAccountId);
    if (!acct) throw new Error('Outflow account not found.');
    if (acct.isArchived) throw new Error(ARCHIVED_ACCOUNT_CLOSED_MESSAGE);
  }
  if (inflowAccountId) {
    const acct = await getAccount(db, userId, inflowAccountId);
    if (!acct) throw new Error('Inflow account not found.');
    if (acct.isArchived) throw new Error(ARCHIVED_ACCOUNT_CLOSED_MESSAGE);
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
    cashbackPercentBp:
      parsed.cashbackPercentBp === undefined
        ? null
        : parsed.cashbackPercentBp,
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

export type CreateTransactionOptions = {
  /** Default `manual`. Recurring posts use `recurring` + template id. */
  status?: TransactionStatus;
  recurringTemplateId?: string | null;
  /** Full SMS body when status is `sms`. */
  smsBody?: string | null;
  /** SMS inbox fingerprint — marked `added` in the same write as the insert. */
  smsFingerprint?: string | null;
};

/**
 * Unqueued insert — caller already holds `runDbWrite` + `withDbTransaction`.
 * Same pattern as `upsertSmsFingerprintAddedInWrite`.
 */
export async function createTransactionInWrite(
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
  const smsFingerprint = options.smsFingerprint?.trim() || null;
  if (status === 'recurring' && !recurringTemplateId) {
    throw new Error('Recurring posts require a template id.');
  }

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

  // Live card value at create; screens never send a snapshot.
  const rewardPointValuePaise = await stampedRewardPointValuePaise(
    db,
    userId,
    primaryAccountIdForRewardStamp(data),
  );

  await db.runAsync(
    `INSERT INTO transactions (
      id, user_id, display_id, transaction_date, transaction_time, sort_key,
      type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
      outflow_account_id, inflow_account_id, category_id, subcategory_id,
      payment_mode_id, payee_id, remarks, cashback_percent_bp, cashback_rate_set,
      reward_point_value_paise,
      linked_transaction_id, is_reconciled, status, sms_body, recurring_template_id,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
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
    storedCashbackColumns(data.cashbackPercentBp).cashbackPercentBp,
    storedCashbackColumns(data.cashbackPercentBp).cashbackRateSet,
    rewardPointValuePaise,
    data.linkedTransactionId,
    data.isReconciled ? 1 : 0,
    status,
    smsBody,
    recurringTemplateId,
    now,
    now,
  );

  await replaceTags(db, userId, id, data.tagIds);

  if (smsFingerprint) {
    await upsertSmsFingerprintAddedInWrite(
      db,
      userId,
      smsFingerprint,
      id,
    );
  }

  await db.runAsync(
    `UPDATE user_profile
     SET next_display_txn_seq = ?, updated_at = ?
     WHERE id = ?`,
    seq + 1,
    now,
    userId,
  );

  const created = await getTransaction(db, userId, id);
  if (!created) {
    throw new Error('Transaction was not saved. Please try again.');
  }
  return created;
}

export async function createTransaction(
  db: AppDatabase,
  userId: string,
  input: TransactionInput,
  options: CreateTransactionOptions = {},
): Promise<Transaction> {
  return runDbWrite(async () => {
    let insertedId = '';
    await withDbTransaction(db, async () => {
      const row = await createTransactionInWrite(db, userId, input, options);
      insertedId = row.id;
    });
    const created = await getTransaction(db, userId, insertedId);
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

  // Keep the stored snapshot unless the cashback % or primary account changed.
  const prevPrimaryAccountId = primaryAccountIdForRewardStamp(existing);
  const nextPrimaryAccountId = primaryAccountIdForRewardStamp(data);
  const shouldRestampRewardPointValue =
    data.cashbackPercentBp !== existing.cashbackPercentBp ||
    nextPrimaryAccountId !== prevPrimaryAccountId;

  return runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      // Allocate inside the write txn so concurrent date-moves cannot share MAX+1.
      let sortKey = existing.sortKey;
      if (data.transactionDate !== existing.transactionDate) {
        sortKey = await nextSortKeyForDate(db, userId, data.transactionDate);
      }

      const rewardPointValuePaise = shouldRestampRewardPointValue
        ? await stampedRewardPointValuePaise(db, userId, nextPrimaryAccountId)
        : existing.rewardPointValuePaise;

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
          cashback_rate_set = ?,
          reward_point_value_paise = ?,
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
        storedCashbackColumns(data.cashbackPercentBp).cashbackPercentBp,
        storedCashbackColumns(data.cashbackPercentBp).cashbackRateSet,
        rewardPointValuePaise,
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
 * Remove SMS from a posted transaction (Edit → Remove SMS).
 * Status becomes manual; the fingerprint can appear in the inbox again.
 */
export async function detachSmsFromTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  fingerprint: string,
): Promise<void> {
  await runDbWrite(async () => {
    await db.runAsync(
      `UPDATE transactions
       SET status = 'manual', sms_body = NULL, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      nowIso(),
      transactionId,
      userId,
    );
    await clearSmsFingerprintAdded(db, userId, fingerprint);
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
  const outflow = existing.outflowAccountId
    ? await getAccount(db, userId, existing.outflowAccountId)
    : null;
  const inflow = existing.inflowAccountId
    ? await getAccount(db, userId, existing.inflowAccountId)
    : null;
  if (
    transactionTouchesArchivedAccount(
      outflow?.isArchived === true,
      inflow?.isArchived === true,
    )
  ) {
    throw new Error(ARCHIVED_ACCOUNT_CLOSED_MESSAGE);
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
