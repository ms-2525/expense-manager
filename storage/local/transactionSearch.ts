/**
 * Transaction search pools, link picker, and global-recent list enrichment.
 */

import {
  globalListAccountPresentation,
  globalListSignedAmountMinor,
  matchesTransactionLinkSearch,
  transactionPrimaryAmountMinor,
  type TransactionLinkSearchRow,
} from '@/domain/transactions';

import {
  listTransactionIdsWithAttachments,
} from './attachments';
import type { AppDatabase } from './db';
import { listLinkParticipantIds } from './linkParticipants';
import {
  loadAccountMetaMap,
  loadCategoryNameIconMap,
  loadPayeeNameMap,
  loadPaymentModeNameMap,
  loadSubcategoryNameIconMap,
  loadTagNameMap,
} from './masterLookups';
import {
  listTransactionsForAccount,
  loadTagIdsForMany,
} from './transactionCrud';
import {
  mapRow,
  TX_ORDER_RECENT,
  TX_SELECT,
  type Transaction,
  type TxRow,
} from './transactionTypes';

/** Max candidates loaded before domain text filter (§10.8 search). */
const LINK_SEARCH_POOL = 250;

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
  /** Live category flag — expense + investment → kind tag "Investment". */
  categoryIsInvestment: boolean;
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
  /** Primary / from account on the global pill is archived. */
  accountArchived: boolean;
  /** Transfer to-account on the global pill is archived. */
  accountToArchived: boolean;
  /** True when this row is a link child or a parent with children. */
  isLinked: boolean;
  /** True when the txn has at least one file attachment row. */
  hasAttachment: boolean;
};

const GLOBAL_RECENT_DEFAULT_LIMIT = 50;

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
      categoryIsInvestment:
        tx.type === 'expense' && cat?.isInvestment === true,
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
 * First-page / Load-next page size for global search (browse + link).
 * Not a hard ceiling — Load next grows the window past this.
 */
export const TRANSACTION_SEARCH_POOL_LIMIT = 400;

/** Safety ceiling so a runaway window cannot pull the whole ledger at once. */
const SEARCH_POOL_WINDOW_MAX = 10_000;

/** Resolve a search window size (min 1). Default = first page (400). */
export function resolveSearchPoolLimit(requested?: number): number {
  if (requested == null) return TRANSACTION_SEARCH_POOL_LIMIT;
  return Math.max(1, Math.min(requested, SEARCH_POOL_WINDOW_MAX));
}

/** One page of the global search pool (account scope is the full history). */
export type TransactionSearchPoolPage = {
  rows: GlobalRecentTransaction[];
  hasMore: boolean;
};

/**
 * Search / filter pool (Home, Global, account doorway, link mode).
 * Global: newest `limit` rows from `offset` (page size
 * {@link TRANSACTION_SEARCH_POOL_LIMIT}); `hasMore` when older rows exist.
 * Account-scoped: full history for that account (not global-recent ∩ filter).
 */
export async function listTransactionsForSearch(
  db: AppDatabase,
  userId: string,
  options: { accountId?: string; limit?: number; offset?: number } = {},
): Promise<TransactionSearchPoolPage> {
  const accountId = options.accountId?.trim() || undefined;

  if (accountId) {
    const accountTxs = await listTransactionsForAccount(db, userId, accountId);
    // listTransactionsForAccount is chronological; search UI expects newest first.
    const newestFirst = [...accountTxs].reverse();
    const rows = await enrichTransactionsAsGlobalRecent(
      db,
      userId,
      newestFirst,
    );
    return { rows, hasMore: false };
  }

  const limit = resolveSearchPoolLimit(options.limit);
  const offset = Math.max(0, options.offset ?? 0);
  const rows = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER_RECENT} LIMIT ? OFFSET ?`,
    userId,
    limit + 1,
    offset,
  );
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  if (page.length === 0) return { rows: [], hasMore: false };

  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    page.map((r) => r.id),
  );
  const transactions = page.map((row) => mapRow(row, tagMap.get(row.id) ?? []));
  return {
    rows: await enrichTransactionsAsGlobalRecent(db, userId, transactions),
    hasMore,
  };
}
