/**
 * Analysis storage — thin read layer that produces AnalysisLine[]
 * from transactions + master lookups. Pure query; no write path.
 */

import type { AnalysisLine } from '@/domain/analysis';
import type { TransactionType } from '@/domain/transactions';

import type { AppDatabase } from './db';

type TxRow = {
  id: string;
  user_id: string;
  transaction_date: string;
  transaction_time: string | null;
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
};

/**
 * Load analysis lines for a date span (inclusive).
 * Enriches with master names (categories, subcategories, accounts,
 * payment modes, payees, tags) so the domain aggregation functions
 * receive ready-to-consume lines.
 *
 * Transfer rules: analysis lines for transfers exclude category/subcategory
 * (product rule: transfer has no category). categoryId/subcategoryId are
 * always null for transfer lines.
 */
export async function listAnalysisLines(
  db: AppDatabase,
  userId: string,
  startIso: string,
  endIso: string,
): Promise<AnalysisLine[]> {
  const rows = await db.getAllAsync<TxRow>(
    `SELECT id, user_id, transaction_date, transaction_time,
            type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
            outflow_account_id, inflow_account_id,
            category_id, subcategory_id, payment_mode_id, payee_id, remarks
     FROM transactions
     WHERE user_id = ?
       AND transaction_date >= ?
       AND transaction_date <= ?
     ORDER BY transaction_date ASC`,
    userId,
    startIso,
    endIso,
  );

  if (rows.length === 0) return [];

  // Collect all master IDs for batch lookup
  const accountIds = new Set<string>();
  const catIds = new Set<string>();
  const subIds = new Set<string>();
  const modeIds = new Set<string>();
  const payeeIds = new Set<string>();

  for (const row of rows) {
    if (row.outflow_account_id) accountIds.add(row.outflow_account_id);
    if (row.inflow_account_id) accountIds.add(row.inflow_account_id);
    if (row.type !== 'transfer') {
      if (row.category_id) catIds.add(row.category_id);
      if (row.subcategory_id) subIds.add(row.subcategory_id);
    }
    if (row.payment_mode_id) modeIds.add(row.payment_mode_id);
    if (row.payee_id) payeeIds.add(row.payee_id);
  }

  // Batch load names
  const [accountMap, catMap, subMap, modeMap, payeeMap, tagMap] =
    await Promise.all([
      loadAccountNames(db, userId, [...accountIds]),
      loadCategoryNames(db, userId, [...catIds]),
      loadSubcategoryNames(db, userId, [...subIds]),
      loadPaymentModeNames(db, userId, [...modeIds]),
      loadPayeeNames(db, userId, [...payeeIds]),
      loadTagIdsForMany(db, userId, rows.map((r) => r.id)),
    ]);

  // Batch load tag names
  const allTagIds = new Set<string>();
  for (const ids of tagMap.values()) {
    for (const tid of ids) allTagIds.add(tid);
  }
  const tagNameMap = await loadTagNames(db, userId, [...allTagIds]);

  return rows.map((row) => {
    const isTransfer = row.type === 'transfer';
    const amountMinor = isTransfer
      ? row.transfer_amount_minor
      : row.type === 'income'
        ? row.income_amount_minor
        : row.expense_amount_minor;

    const acctId = isTransfer || row.type === 'expense'
      ? row.outflow_account_id
      : row.inflow_account_id;

    const catId = isTransfer ? null : (row.category_id ?? null);
    const subId = isTransfer ? null : (row.subcategory_id ?? null);

    const catInfo = catId ? catMap.get(catId) : undefined;
    const subInfo = subId ? subMap.get(subId) : undefined;
    const txnTagIds = tagMap.get(row.id) ?? [];

    return {
      transactionId: row.id,
      transactionDate: row.transaction_date,
      type: row.type,
      amountMinor,
      accountId: acctId,
      accountName: acctId ? (accountMap.get(acctId) ?? null) : null,
      categoryId: catId,
      categoryName: catInfo?.name ?? null,
      categoryIcon: catInfo?.icon ?? null,
      subcategoryId: subId,
      subcategoryName: subInfo?.name ?? null,
      subcategoryIcon: subInfo?.icon ?? null,
      paymentModeId: row.payment_mode_id ?? null,
      paymentModeName: row.payment_mode_id
        ? (modeMap.get(row.payment_mode_id) ?? null)
        : null,
      payeeId: row.payee_id ?? null,
      payeeName: row.payee_id
        ? (payeeMap.get(row.payee_id) ?? null)
        : null,
      tagIds: txnTagIds,
      tagNames: txnTagIds
        .map((id) => tagNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
      remarks: row.remarks ?? null,
    };
  });
}

async function loadAccountNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM accounts WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}

type CatInfo = { name: string; icon: string | null };

async function loadCategoryNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, CatInfo>> {
  const map = new Map<string, CatInfo>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string; icon: string | null }>(
    `SELECT id, name, icon FROM categories WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, { name: r.name, icon: r.icon });
  return map;
}

type SubInfo = { name: string; icon: string | null };

async function loadSubcategoryNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, SubInfo>> {
  const map = new Map<string, SubInfo>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string; icon: string | null }>(
    `SELECT id, name, icon FROM subcategories WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, { name: r.name, icon: r.icon });
  return map;
}

async function loadPaymentModeNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM payment_modes WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}

async function loadPayeeNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM payees WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}

async function loadTagIdsForMany(
  db: AppDatabase,
  userId: string,
  transactionIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  for (const id of transactionIds) map.set(id, []);
  if (transactionIds.length === 0) return map;

  const placeholders = transactionIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ transaction_id: string; tag_id: string }>(
    `SELECT tt.transaction_id, tt.tag_id
     FROM transaction_tags tt
     INNER JOIN tags t ON t.id = tt.tag_id AND t.user_id = tt.user_id
     WHERE tt.user_id = ? AND tt.transaction_id IN (${placeholders})
     ORDER BY t.sort_order ASC, lower(t.name) ASC`,
    userId,
    ...transactionIds,
  );
  for (const row of rows) {
    const list = map.get(row.transaction_id);
    if (list) list.push(row.tag_id);
  }
  return map;
}

async function loadTagNames(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM tags WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}
