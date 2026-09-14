/**
 * commitImport — transactional insert of validated Excel rows (ticket 09).
 * New T-ids, status excel_import, same-day file row order, no partial write.
 * Balances are not written here — domain recomputes on ledger read.
 */

import { storedCashbackColumns } from '@/domain/money';
import {
  primaryAccountIdForRewardStamp,
  stampedRewardPointValuePaise,
} from '@/features/rewardConversion';
import type { AppDatabase } from '@/storage/local';
import {
  clearAllPaints,
  formatDisplayTxnId,
  runDbWrite,
  withDbTransaction,
} from '@/storage/local';
import { newId, nowIso } from '@/storage/local/ids';

import type {
  CommitImportResult,
  ImportTypeCounts,
  ValidatedImportRow,
} from './types';
import { emptyTypeCounts } from './exportCounts';

async function maxSortKeyForDate(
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
  return row?.m ?? 0;
}

/**
 * Insert all validated rows in one SQLite transaction.
 * Failure rolls back — no partial ledger.
 */
export async function commitImport(
  db: AppDatabase,
  userId: string,
  rows: readonly ValidatedImportRow[],
): Promise<CommitImportResult> {
  if (rows.length === 0) {
    throw new Error('Nothing to import.');
  }

  return runDbWrite(async () => {
    let firstDisplayId = '';
    let lastDisplayId = '';
    const counts: ImportTypeCounts = emptyTypeCounts();

    await withDbTransaction(db, async () => {
      const fileDisplayToNewId = new Map<string, string>();
      const insertedIds: string[] = [];

      const profile = await db.getFirstAsync<{
        next_display_txn_seq: number;
      }>(`SELECT next_display_txn_seq FROM user_profile WHERE id = ?`, userId);
      if (!profile) {
        throw new Error('Profile not found.');
      }

      let seq = profile.next_display_txn_seq;
      const now = nowIso();
      const sortCursor = new Map<string, number>();

      for (const row of rows) {
        const displayId = formatDisplayTxnId(seq);
        if (!firstDisplayId) firstDisplayId = displayId;
        lastDisplayId = displayId;

        let nextSort = sortCursor.get(row.transactionDate);
        if (nextSort == null) {
          nextSort = await maxSortKeyForDate(
            db,
            userId,
            row.transactionDate,
          );
        }
        nextSort += 1;
        sortCursor.set(row.transactionDate, nextSort);

        const id = newId();
        if (row.fileDisplayId) {
          const key = row.fileDisplayId.toUpperCase();
          if (!fileDisplayToNewId.has(key)) {
            fileDisplayToNewId.set(key, id);
          }
        }

        // Excel has its own INSERT (not createTransaction), so it stamps here.
        const rewardPointValuePaise = await stampedRewardPointValuePaise(
          db,
          userId,
          primaryAccountIdForRewardStamp(row),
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
            ?, 0, 'excel_import', NULL, NULL,
            ?, ?
          )`,
          id,
          userId,
          displayId,
          row.transactionDate,
          row.transactionTime,
          nextSort,
          row.type,
          row.incomeAmountMinor,
          row.expenseAmountMinor,
          row.transferAmountMinor,
          row.outflowAccountId,
          row.inflowAccountId,
          row.categoryId,
          row.subcategoryId,
          row.paymentModeId,
          row.payeeId,
          row.remarks,
          storedCashbackColumns(row.cashbackPercentBp).cashbackPercentBp,
          storedCashbackColumns(row.cashbackPercentBp).cashbackRateSet,
          rewardPointValuePaise,
          row.linkedTransactionId,
          now,
          now,
        );
        insertedIds.push(id);

        for (const tagId of row.tagIds) {
          await db.runAsync(
            `INSERT INTO transaction_tags (transaction_id, tag_id, user_id)
             VALUES (?, ?, ?)`,
            id,
            tagId,
            userId,
          );
        }

        counts.total += 1;
        if (row.type === 'income') counts.income += 1;
        else if (row.type === 'expense') counts.expense += 1;
        else counts.transfer += 1;

        seq += 1;
      }

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i]!;
        if (row.linkedTransactionId || !row.linkedFileDisplayId) continue;
        const parentId = fileDisplayToNewId.get(
          row.linkedFileDisplayId.toUpperCase(),
        );
        const childId = insertedIds[i];
        if (!parentId || !childId) continue;
        await db.runAsync(
          `UPDATE transactions SET linked_transaction_id = ? WHERE id = ?`,
          parentId,
          childId,
        );
      }

      await db.runAsync(
        `UPDATE user_profile
         SET next_display_txn_seq = ?, updated_at = ?
         WHERE id = ?`,
        seq,
        now,
        userId,
      );
    });

    // Bulk books write — clear all paints so pre-import snapshots cannot stick.
    clearAllPaints();

    return {
      insertedCount: rows.length,
      firstDisplayId,
      lastDisplayId,
      counts,
    };
  });
}
