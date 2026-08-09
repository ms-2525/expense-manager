/**
 * Home summary widgets — pure aggregations for a selected Home period window.
 * Used by useHomeOverview so period dropdown / steppers always recompute stats.
 */

import {
  type HomePeriodWindow,
} from '@/domain/dates/homePeriod';

import { cashflowPeriodTotalsFromHomeLines } from './cashflowScope';
import type { LedgerPeriodTotals } from './ledgerPeriodStats';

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
  /** Signed net (account scope); portfolio keeps 0 — legs cancel. */
  transferMinor: number;
  transferCount: number;
  /** One-way transfer volume (sum of outbound legs); portfolio widget display. */
  transferVolumeMinor: number;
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
    transferVolumeMinor: 0,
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
 * Signed cash-flow minors — portfolio scope (Rule A) via {@link cashflowPeriodTotalsFromHomeLines}.
 */
export function summarizePeriodFlowInWindow(
  lines: readonly HomePeriodStatLine[],
  window: HomePeriodWindow,
): HomePeriodFlowTotals {
  return cashflowPeriodTotalsFromHomeLines('portfolio', lines, window);
}

/**
 * Per-account period flow — account scope (Rule B); matches ledger period stats.
 */
export function summarizeAccountPeriodFlowInWindow(
  lines: readonly HomePeriodStatLine[],
  accountId: string,
  window: HomePeriodWindow,
): HomePeriodFlowTotals {
  return cashflowPeriodTotalsFromHomeLines(
    'account',
    lines,
    window,
    accountId,
  );
}

/** Map Home period-flow totals into ledger period shape (e.g. Home widget grid). */
export function homePeriodFlowToLedgerTotals(
  flow: HomePeriodFlowTotals,
): LedgerPeriodTotals {
  return {
    expenseMinor: flow.expenseMinor,
    expenseCount: flow.expenseCount,
    investmentMinor: flow.investmentMinor,
    investmentCount: flow.investmentCount,
    incomeMinor: flow.incomeMinor,
    incomeCount: flow.incomeCount,
    transferMinor: flow.transferVolumeMinor,
    transferCount: flow.transferCount,
    netMinor:
      flow.incomeMinor +
      flow.expenseMinor +
      flow.investmentMinor +
      flow.transferMinor,
    netCount:
      flow.expenseCount +
      flow.investmentCount +
      flow.incomeCount +
      flow.transferCount,
  };
}
