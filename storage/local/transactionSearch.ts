/**
 * Transaction search list and global-recent list enrichment.
 */

import {
  globalListDayTotalsFromSignedRows,
  type LedgerPeriodTotals,
} from '@/domain/money';
import {
  globalListAccountPresentation,
  globalListSignedAmountMinor,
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
import { displayAmountForAccount } from './transactionLedger';
import {
  mapRow,
  TX_ORDER_RECENT,
  TX_SELECT,
  type Transaction,
  type TxRow,
} from './transactionTypes';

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
 * Reverse-chronological; offset paging for “Load next” until history ends.
 * No hard cap — search still uses {@link listTransactionsForSearch}.
 */
export async function listGlobalRecentTransactions(
  db: AppDatabase,
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<GlobalRecentTransaction[]> {
  const limit = Math.max(
    1,
    Math.floor(options.limit ?? GLOBAL_RECENT_DEFAULT_LIMIT),
  );
  const offset = Math.max(0, Math.floor(options.offset ?? 0));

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
 * Full-calendar-day Net for the Global Transactions tab, independent of
 * the loaded page slice. Pass the dates that appear on the current page.
 */
export async function listGlobalDayTotalsForIsoDates(
  db: AppDatabase,
  userId: string,
  isoDates: readonly string[],
): Promise<Map<string, LedgerPeriodTotals>> {
  const dates = [...new Set(isoDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))];
  if (dates.length === 0) return new Map();

  // SQLite caps host parameters; chunk when many days are loaded.
  const DATE_CHUNK = 400;
  const rows: TxRow[] = [];
  for (let i = 0; i < dates.length; i += DATE_CHUNK) {
    const chunk = dates.slice(i, i + DATE_CHUNK);
    const part = await db.getAllAsync<TxRow>(
      `${TX_SELECT} WHERE user_id = ? AND transaction_date IN (${chunk.map(() => '?').join(',')})`,
      userId,
      ...chunk,
    );
    rows.push(...part);
  }
  const transactions = rows.map((row) => mapRow(row, []));
  const catIds = [
    ...new Set(
      transactions
        .map((tx) => tx.categoryId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const catMap = await loadCategoryNameIconMap(db, userId, catIds);
  return globalListDayTotalsFromSignedRows(
    transactions.map((tx) => ({
      transactionDate: tx.transactionDate,
      type: tx.type,
      amountMinor: globalListSignedAmountMinor(tx),
      categoryIsInvestment:
        tx.type === 'expense' &&
        tx.categoryId != null &&
        catMap.get(tx.categoryId)?.isInvestment === true,
    })),
  );
}

/**
 * Search / filter list (Home, Global, account doorway, link mode).
 * Always the full history (newest first). One account → that account only;
 * otherwise every transaction. Do not reintroduce a 400 / Load-next window.
 */
export async function listTransactionsForSearch(
  db: AppDatabase,
  userId: string,
  options: { accountId?: string } = {},
): Promise<GlobalRecentTransaction[]> {
  const accountId = options.accountId?.trim() || undefined;

  if (accountId) {
    const accountTxs = await listTransactionsForAccount(db, userId, accountId);
    // listTransactionsForAccount is chronological; search UI expects newest first.
    const rows = await enrichTransactionsAsGlobalRecent(
      db,
      userId,
      [...accountTxs].reverse(),
    );
    return rows.map((row) => ({
      ...row,
      amountMinor: displayAmountForAccount(row, accountId),
    }));
  }

  const raw = await db.getAllAsync<TxRow>(
    `${TX_SELECT} WHERE user_id = ? ${TX_ORDER_RECENT}`,
    userId,
  );
  if (raw.length === 0) return [];

  const tagMap = await loadTagIdsForMany(
    db,
    userId,
    raw.map((r) => r.id),
  );
  const transactions = raw.map((row) => mapRow(row, tagMap.get(row.id) ?? []));
  return enrichTransactionsAsGlobalRecent(db, userId, transactions);
}
