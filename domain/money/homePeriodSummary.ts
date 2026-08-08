/**
 * Home summary widgets — pure aggregations for a selected Home period window.
 * Used by useHomeOverview so period dropdown / steppers always recompute stats.
 */

import {
  isoDateInHomeWindow,
  type HomePeriodWindow,
} from '@/domain/dates/homePeriod';

import {
  foldReportingFlowTotals,
  type ReportingFlowLine,
} from './reportingFlow';

export type HomePeriodStatLine = {
  accountId: string;
  type: 'income' | 'expense' | 'transfer';
  deltaMinor: number;
  transactionDate: string;
  /** Live category flag (expense only); missing/false = lifestyle expense. */
  categoryIsInvestment?: boolean;
};

export type HomePeriodAccount = {
  id: string;
  openingBalanceMinor: number;
};

export type HomeBalancePolarity = {
  /** Sum of display balances > 0 (as of period end). */
  positiveMinor: number;
  positiveAccounts: number;
  /** Sum of display balances < 0 (as of period end). */
  negativeMinor: number;
  negativeAccounts: number;
  netMinor: number;
  totalAccounts: number;
};

export type HomePeriodFlowTotals = {
  incomeMinor: number;
  incomeCount: number;
  expenseMinor: number;
  expenseCount: number;
  investmentMinor: number;
  investmentCount: number;
  transferMinor: number;
  transferCount: number;
};

export function emptyHomePeriodFlowTotals(): HomePeriodFlowTotals {
  return {
    incomeMinor: 0,
    incomeCount: 0,
    expenseMinor: 0,
    expenseCount: 0,
    investmentMinor: 0,
    investmentCount: 0,
    transferMinor: 0,
    transferCount: 0,
  };
}

/**
 * Cash-flow signed delta → form amount for reporting fold.
 * expense spend delta −X → form +X; refund +X → form −X.
 * income/transfer: abs of cash-flow delta (volume) for Home display consistency.
 */
function formAmountFromHomeDelta(
  type: HomePeriodStatLine['type'],
  deltaMinor: number,
): number {
  if (type === 'expense') return -deltaMinor;
  return Math.abs(deltaMinor);
}

function toReportingLine(line: HomePeriodStatLine): ReportingFlowLine {
  return {
    type: line.type,
    amountMinor: formAmountFromHomeDelta(line.type, line.deltaMinor),
    categoryIsInvestment: line.categoryIsInvestment === true,
  };
}

/**
 * Balance / Outstanding / Net as of the **end** of the selected window
 * (opening + all signed deltas with date ≤ end; unbounded = full history).
 */
export function summarizeBalancePolarityAsOfPeriodEnd(
  accounts: readonly HomePeriodAccount[],
  lines: readonly HomePeriodStatLine[],
  window: HomePeriodWindow,
): HomeBalancePolarity {
  const endIso = window.bounded ? window.endIso : null;

  const deltaSumByAccount = new Map<string, number>();
  for (const line of lines) {
    if (endIso != null && line.transactionDate > endIso) continue;
    deltaSumByAccount.set(
      line.accountId,
      (deltaSumByAccount.get(line.accountId) ?? 0) + line.deltaMinor,
    );
  }

  let positiveMinor = 0;
  let positiveAccounts = 0;
  let negativeMinor = 0;
  let negativeAccounts = 0;
  let netMinor = 0;

  for (const account of accounts) {
    const bal =
      account.openingBalanceMinor + (deltaSumByAccount.get(account.id) ?? 0);
    netMinor += bal;
    if (bal > 0) {
      positiveMinor += bal;
      positiveAccounts += 1;
    } else if (bal < 0) {
      negativeMinor += bal;
      negativeAccounts += 1;
    }
  }

  return {
    positiveMinor,
    positiveAccounts,
    negativeMinor,
    negativeAccounts,
    netMinor,
    totalAccounts: accounts.length,
  };
}

/**
 * Income / expense / investment / transfer **inside** the selected window.
 * Expense vs investment split uses shared {@link foldReportingFlowTotals} (E1/R1).
 * Transfer lines hit two accounts — amounts and counts are halved.
 */
export function summarizePeriodFlowInWindow(
  lines: readonly HomePeriodStatLine[],
  window: HomePeriodWindow,
): HomePeriodFlowTotals {
  const inWindow = lines.filter((line) =>
    isoDateInHomeWindow(line.transactionDate, window),
  );
  const folded = foldReportingFlowTotals(inWindow.map(toReportingLine));
  return {
    incomeMinor: folded.incomeMinor,
    incomeCount: folded.incomeCount,
    expenseMinor: folded.expenseMinor,
    expenseCount: folded.expenseCount,
    investmentMinor: folded.investmentMinor,
    investmentCount: folded.investmentCount,
    transferMinor: Math.round(folded.transferMinor / 2),
    transferCount: Math.round(folded.transferCount / 2),
  };
}

/**
 * Per-account period flow (no transfer undouble — one leg per account).
 * Same SSOT split as the portfolio summary.
 */
export function summarizeAccountPeriodFlowInWindow(
  lines: readonly HomePeriodStatLine[],
  accountId: string,
  window: HomePeriodWindow,
): HomePeriodFlowTotals {
  const filtered = lines.filter(
    (line) =>
      line.accountId === accountId &&
      isoDateInHomeWindow(line.transactionDate, window),
  );
  const folded = foldReportingFlowTotals(filtered.map(toReportingLine));
  return {
    incomeMinor: folded.incomeMinor,
    incomeCount: folded.incomeCount,
    expenseMinor: folded.expenseMinor,
    expenseCount: folded.expenseCount,
    investmentMinor: folded.investmentMinor,
    investmentCount: folded.investmentCount,
    transferMinor: folded.transferMinor,
    transferCount: folded.transferCount,
  };
}
