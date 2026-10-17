/**
 * Slim past-spend rows for Cashback % suggestions on Add / Edit.
 * One account’s expense/income only — no tags, no transfers, no paint cache.
 */

import type { CashbackSuggestSpend } from '@/domain/transactions';
import { readStoredCashbackPercentBp } from '@/domain/money';
import { primaryAccountIdForRewardStamp } from '@/features/rewardConversion/domain/primaryAccount';

import type { AppDatabase } from './db';

type SuggestRow = {
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
  cashback_percent_bp: number;
  cashback_rate_set: number;
};

function primaryAccountId(row: SuggestRow): string | null {
  const type =
    row.type === 'income' || row.type === 'expense' || row.type === 'transfer'
      ? row.type
      : 'transfer';
  return primaryAccountIdForRewardStamp({
    type,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
  });
}

/** Map SQL / fixture rows. Transfers and other accounts are dropped. */
export function mapCashbackSuggestSpends(
  rows: readonly SuggestRow[],
  accountId: string,
): CashbackSuggestSpend[] {
  const out: CashbackSuggestSpend[] = [];
  for (const row of rows) {
    if (primaryAccountId(row) !== accountId) continue;
    out.push({
      accountId,
      categoryId: row.category_id,
      subcategoryId: row.subcategory_id,
      payeeId: row.payee_id,
      percentBp: readStoredCashbackPercentBp(
        row.cashback_percent_bp,
        row.cashback_rate_set,
      ),
    });
  }
  return out;
}

export async function listCashbackSuggestSpends(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<CashbackSuggestSpend[]> {
  const rows = await db.getAllAsync<SuggestRow>(
    `SELECT type, outflow_account_id, inflow_account_id,
            category_id, subcategory_id, payee_id,
            cashback_percent_bp, cashback_rate_set
     FROM transactions
     WHERE user_id = ?
       AND type IN ('expense', 'income')
       AND (
         (type = 'expense' AND outflow_account_id = ?)
         OR (type = 'income' AND inflow_account_id = ?)
       )`,
    userId,
    accountId,
    accountId,
  );
  return mapCashbackSuggestSpends(rows, accountId);
}
