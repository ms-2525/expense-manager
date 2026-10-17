/**
 * Period totals for account ledger windows (month list, day headers, Home cards).
 * Uses signed account deltas only — same source as running balance (T1).
 * Expense vs Investment presentation split matches `classifyReportingFlow`.
 */

import type { HomePeriodWindow } from '@/domain/dates/homePeriod';
import { isoDateInHomeWindow } from '@/domain/dates/homePeriod';

import { classifyReportingFlow } from './reportingFlow';
import type { LedgerTransactionType } from './runningBalance';

export type LedgerPeriodTotals = {
  expenseMinor: number;
  /** Expense txs on investment categories (signed deltas; lifestyle Exp excludes these). */
  investmentMinor: number;
  incomeMinor: number;
  transferMinor: number;
  /** Sum of all signed deltas in the window (= balance change). */
  netMinor: number;
  expenseCount: number;
  investmentCount: number;
  incomeCount: number;
  transferCount: number;
  /** All transactions in the window. */
  netCount: number;
};

export type LedgerStatLine = {
  type: LedgerTransactionType;
  deltaMinor: number;
  /** Live category flag — expense + investment → Inv bucket. */
  categoryIsInvestment?: boolean;
};

/** Account-scoped signed line for Home period aggregation. */
export type AccountPeriodStatInput = LedgerStatLine & {
  accountId: string;
  transactionDate: string;
};

export function emptyLedgerPeriodTotals(): LedgerPeriodTotals {
  return {
    expenseMinor: 0,
    investmentMinor: 0,
    incomeMinor: 0,
    transferMinor: 0,
    netMinor: 0,
    expenseCount: 0,
    investmentCount: 0,
    incomeCount: 0,
    transferCount: 0,
    netCount: 0,
  };
}

/** Fold one signed account line into period totals. */
export function addLedgerStatLine(
  totals: LedgerPeriodTotals,
  line: LedgerStatLine,
): LedgerPeriodTotals {
  const next = { ...totals };
  next.netMinor += line.deltaMinor;
  next.netCount += 1;
  const flow = classifyReportingFlow(
    line.type,
    line.categoryIsInvestment === true,
  );
  if (flow === 'expense') {
    next.expenseMinor += line.deltaMinor;
    next.expenseCount += 1;
  } else if (flow === 'investment') {
    next.investmentMinor += line.deltaMinor;
    next.investmentCount += 1;
  } else if (flow === 'income') {
    next.incomeMinor += line.deltaMinor;
    next.incomeCount += 1;
  } else {
    next.transferMinor += line.deltaMinor;
    next.transferCount += 1;
  }
  return next;
}

export function summarizeLedgerLines(
  lines: readonly LedgerStatLine[],
): LedgerPeriodTotals {
  let totals = emptyLedgerPeriodTotals();
  for (const line of lines) {
    totals = addLedgerStatLine(totals, line);
  }
  return totals;
}

/** ISO date → `YYYY-MM` month key. */
export function yearMonthFromIsoDate(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export type GlobalListDayTotalRow = LedgerStatLine & {
  transactionDate: string;
  amountMinor: number;
};

/**
 * Search / global-list period totals from signed list amounts.
 * Transfers stay in Trf (and in `netCount`) but do not move Net — same
 * wallet-neutral rule as {@link globalListDayDeltaMinor}.
 */
export function summarizeGlobalListTotals(
  rows: readonly (Pick<GlobalListDayTotalRow, 'type' | 'amountMinor'> &
    Partial<Pick<LedgerStatLine, 'categoryIsInvestment'>>)[],
): LedgerPeriodTotals {
  const totals = summarizeLedgerLines(
    rows.map((row) => ({
      type: row.type,
      deltaMinor: row.amountMinor,
      categoryIsInvestment: row.categoryIsInvestment,
    })),
  );
  return {
    ...totals,
    netMinor:
      totals.incomeMinor + totals.expenseMinor + totals.investmentMinor,
  };
}

/**
 * Multi-account (global list / search) day stats: a transfer is + for one
 * account and − for another, so it must not move overall day net.
 * Still counts as a transfer row (`transferCount` / `netCount`).
 */
export function globalListDayDeltaMinor(
  type: LedgerTransactionType,
  listSignedAmountMinor: number,
): number {
  if (type === 'transfer') return 0;
  return listSignedAmountMinor;
}

/**
 * Which list the day delta is for. `accountId` set = one account (Search
 * doorway). Absent = all accounts (Search with no account, Transactions tab).
 */
export type ListDayDeltaScope = {
  accountId?: string | null;
};

/**
 * Day delta Search already shows, shared with the Transactions tab.
 *
 * One account: keep that account's signed list amount. A transfer out stays
 * a signed outflow and moves the day net.
 * All accounts: {@link globalListDayDeltaMinor}. The same transfer is
 * wallet-neutral (0) and does not move the day net.
 *
 * The two figures may differ. Do not use one rule for both.
 */
export function listScopeDayDeltaMinor(
  scope: ListDayDeltaScope,
  type: LedgerTransactionType,
  listSignedAmountMinor: number,
): number {
  if (scope.accountId) return listSignedAmountMinor;
  return globalListDayDeltaMinor(type, listSignedAmountMinor);
}

/**
 * Multi-account day Net from signed list amounts (transfers stay 0 in net).
 * Callers pass the **full calendar day**, not a loaded page slice.
 */
export function globalListDayTotalsFromSignedRows(
  rows: readonly (Pick<GlobalListDayTotalRow, 'transactionDate' | 'type' | 'amountMinor'> &
    Partial<Pick<LedgerStatLine, 'categoryIsInvestment'>>)[],
): Map<string, LedgerPeriodTotals> {
  return totalsByIsoDate(
    rows.map((row) => ({
      transactionDate: row.transactionDate,
      type: row.type,
      deltaMinor: globalListDayDeltaMinor(row.type, row.amountMinor),
      categoryIsInvestment: row.categoryIsInvestment,
    })),
  );
}

/**
 * Group lines by calendar date (`YYYY-MM-DD`) and sum signed deltas.
 * Used for day headers (including D3 full-day totals from all history lines).
 */
export function totalsByIsoDate(
  lines: readonly (LedgerStatLine & { transactionDate: string })[],
): Map<string, LedgerPeriodTotals> {
  const map = new Map<string, LedgerPeriodTotals>();
  for (const line of lines) {
    const prev = map.get(line.transactionDate) ?? emptyLedgerPeriodTotals();
    map.set(line.transactionDate, addLedgerStatLine(prev, line));
  }
  return map;
}

/**
 * Group lines by month (`YYYY-MM`) for the account month list.
 */
export function totalsByYearMonth(
  lines: readonly (LedgerStatLine & { transactionDate: string })[],
): Map<string, LedgerPeriodTotals> {
  const map = new Map<string, LedgerPeriodTotals>();
  for (const line of lines) {
    const key = yearMonthFromIsoDate(line.transactionDate);
    const prev = map.get(key) ?? emptyLedgerPeriodTotals();
    map.set(key, addLedgerStatLine(prev, line));
  }
  return map;
}

/**
 * Per-account I/E/T amounts + counts for a Home period window.
 * Pure — UI/storage only supply lines + window + account id.
 * All-time (unbounded) includes every line for that account.
 */
export function aggregateAccountPeriodStats(
  lines: readonly AccountPeriodStatInput[],
  accountId: string,
  window: HomePeriodWindow,
): LedgerPeriodTotals {
  const filtered = lines.filter(
    (line) =>
      line.accountId === accountId &&
      isoDateInHomeWindow(line.transactionDate, window),
  );
  if (filtered.length === 0) return emptyLedgerPeriodTotals();
  return summarizeLedgerLines(filtered);
}

/**
 * Build a map of accountId → period totals for every account that has lines
 * (or is listed in `accountIds`). Missing accounts get empty totals.
 */
export function aggregatePeriodStatsByAccount(
  lines: readonly AccountPeriodStatInput[],
  accountIds: readonly string[],
  window: HomePeriodWindow,
): Map<string, LedgerPeriodTotals> {
  const map = new Map<string, LedgerPeriodTotals>();
  for (const id of accountIds) {
    map.set(id, aggregateAccountPeriodStats(lines, id, window));
  }
  return map;
}
