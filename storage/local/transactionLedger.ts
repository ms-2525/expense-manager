/**
 * Account ledger, running balances, and signed display amounts.
 * UI never recomputes balance math — use these APIs.
 */

import { bankCheckTickTransactionIds } from '@/domain/bankCheck';
import {
  balanceAfterTransactionMinor,
  balanceMinorThroughDate,
  computeRunningBalances,
  signedDeltaForAccount,
  type LedgerDeltaInput,
  type RunningBalanceLine,
} from '@/domain/money';

import { getAccount, type Account } from './accounts';
import { readAccountLedgerMemoryCache } from './accountLedgerMemoryCache';
import { listBankCheckDays } from './bankCheckDays';
import { listTransactionIdsWithAttachments } from './attachments';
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
import { listTransactionsForAccount } from './transactionCrud';
import {
  moneyRowToDelta,
  TX_MONEY_SELECT,
  type TxMoneyRow,
} from './transactionHomeMoney';
import {
  transactionToLedgerDelta,
  TX_ORDER,
  type Transaction,
} from './transactionTypes';

export type AccountLedgerLine = Transaction & {
  balanceAfterMinor: number;
  deltaMinor: number;
  /** Category / subcategory display helpers for list UI */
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
   * Transfer only: the other account for this ledger’s perspective.
   * Null for income/expense or if the other account is missing.
   */
  counterpartyAccountName: string | null;
  counterpartyAccountIcon: string | null;
  counterpartyAccountType: string | null;
  /** Other account on this transfer is archived. */
  counterpartyAccountArchived: boolean;
  /**
   * Bank check tick reason: this account has a matching saved day whose top
   * transaction is this row. Read-time only — never written to the row.
   * The hand tick (`isReconciled`) stays a separate reason.
   */
  bankCheckTick: boolean;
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

  const [catMap, subMap, modeMap, payeeMap, tagNameMap, counterpartyMetaMap, linkIds, attachmentTxnIds, bankDays] =
    await Promise.all([
      loadCategoryNameIconMap(db, userId, catIds),
      loadSubcategoryNameIconMap(db, userId, subIds),
      loadPaymentModeNameMap(db, userId, modeIds),
      loadPayeeNameMap(db, userId, payeeIds),
      loadTagNameMap(db, userId, allTagIds),
      loadAccountMetaMap(db, userId, [...counterpartyIds]),
      listLinkParticipantIds(db, userId),
      listTransactionIdsWithAttachments(db, userId),
      listBankCheckDays(db, userId, accountId),
    ]);

  const bankCheckTickIds = bankCheckTickTransactionIds({
    openingBalanceMinor: account.openingBalanceMinor,
    accountId,
    deltas,
    bankDays,
  });

  const lines: AccountLedgerLine[] = txs.map((t) => {
    const bl = balanceById.get(t.id);
    const cat = t.categoryId ? catMap.get(t.categoryId) : undefined;
    const sub = t.subcategoryId ? subMap.get(t.subcategoryId) : undefined;
    let counterpartyAccountName: string | null = null;
    let counterpartyAccountIcon: string | null = null;
    let counterpartyAccountType: string | null = null;
    let counterpartyAccountArchived = false;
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
      counterpartyAccountArchived = other?.isArchived === true;
    }
    return {
      ...t,
      balanceAfterMinor: bl?.balanceAfterMinor ?? account.openingBalanceMinor,
      deltaMinor: bl?.deltaMinor ?? 0,
      categoryName: cat?.name ?? null,
      subcategoryName: sub?.name ?? null,
      categoryIcon: cat?.icon ?? null,
      subcategoryIcon: sub?.icon ?? null,
      categoryIsInvestment:
        t.type === 'expense' && cat?.isInvestment === true,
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
      counterpartyAccountArchived,
      bankCheckTick: bankCheckTickIds.has(t.id),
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

async function loadAccountBalanceInputs(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<{ account: Account; deltas: LedgerDeltaInput[] } | null> {
  const account = await getAccount(db, userId, accountId);
  if (!account) return null;
  const deltas = await listMoneyDeltasForAccount(db, userId, accountId);
  return { account, deltas };
}

/**
 * Signed balance the account screen already shows through one calendar day.
 * Null when the account is missing. Does not re-sum in a screen.
 */
export async function getAccountBalanceMinorOnDate(
  db: AppDatabase,
  userId: string,
  accountId: string,
  throughIso: string,
): Promise<number | null> {
  const loaded = await loadAccountBalanceInputs(db, userId, accountId);
  if (!loaded) return null;
  return balanceMinorThroughDate(
    loaded.account.openingBalanceMinor,
    loaded.deltas,
    accountId,
    throughIso,
  );
}

/**
 * Same balance for each requested day, from one ledger read.
 */
export async function getAccountBalancesThroughDates(
  db: AppDatabase,
  userId: string,
  accountId: string,
  dates: readonly string[],
): Promise<{
  account: Account;
  balanceByDate: ReadonlyMap<string, number>;
  /** Every transaction date already read for those balances. */
  transactionDates: readonly string[];
} | null> {
  const loaded = await loadAccountBalanceInputs(db, userId, accountId);
  if (!loaded) return null;
  const balanceByDate = new Map<string, number>();
  for (const date of dates) {
    balanceByDate.set(
      date,
      balanceMinorThroughDate(
        loaded.account.openingBalanceMinor,
        loaded.deltas,
        accountId,
        date,
      ),
    );
  }
  return {
    account: loaded.account,
    balanceByDate,
    transactionDates: loaded.deltas.map((row) => row.transactionDate),
  };
}
