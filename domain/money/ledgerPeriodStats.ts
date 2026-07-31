/**
 * Period totals for account ledger windows (month list, day headers).
 * Uses signed account deltas only — same source as running balance (T1).
 */

import type { LedgerTransactionType } from './runningBalance';

export type LedgerPeriodTotals = {
  expenseMinor: number;
  incomeMinor: number;
  transferMinor: number;
  /** Sum of all signed deltas in the window (= balance change). */
  netMinor: number;
  expenseCount: number;
  incomeCount: number;
  transferCount: number;
  /** All transactions in the window. */
  netCount: number;
};

export type LedgerStatLine = {
  type: LedgerTransactionType;
  deltaMinor: number;
};

export function emptyLedgerPeriodTotals(): LedgerPeriodTotals {
  return {
    expenseMinor: 0,
    incomeMinor: 0,
    transferMinor: 0,
    netMinor: 0,
    expenseCount: 0,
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
  if (line.type === 'expense') {
    next.expenseMinor += line.deltaMinor;
    next.expenseCount += 1;
  } else if (line.type === 'income') {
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
