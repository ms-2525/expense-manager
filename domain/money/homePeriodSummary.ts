/**
 * Home summary widgets — pure aggregations for a selected Home period window.
 * Used by useHomeOverview so period dropdown / steppers always recompute stats.
 */

import {
  isoDateInHomeWindow,
  type HomePeriodWindow,
} from '@/domain/dates/homePeriod';
import { accountBalanceDisplayMinor } from './currentBalance';

export type HomePeriodStatLine = {
  accountId: string;
  type: 'income' | 'expense' | 'transfer';
  deltaMinor: number;
  transactionDate: string;
};

export type HomePeriodAccount = {
  id: string;
  openingBalanceMinor: number;
  isCreditCard: boolean;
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
  transferMinor: number;
  transferCount: number;
};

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
    const domainBal =
      account.openingBalanceMinor + (deltaSumByAccount.get(account.id) ?? 0);
    const display = accountBalanceDisplayMinor(
      domainBal,
      account.isCreditCard,
    );
    netMinor += display;
    if (display > 0) {
      positiveMinor += display;
      positiveAccounts += 1;
    } else if (display < 0) {
      negativeMinor += display;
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
 * Income / expense / transfer **inside** the selected window (start + end).
 * Transfer lines hit two accounts — amounts and counts are halved.
 */
export function summarizePeriodFlowInWindow(
  lines: readonly HomePeriodStatLine[],
  window: HomePeriodWindow,
): HomePeriodFlowTotals {
  let incomeMinor = 0;
  let incomeCount = 0;
  let expenseMinor = 0;
  let expenseCount = 0;
  let transferMinor = 0;
  let transferCount = 0;

  for (const line of lines) {
    if (!isoDateInHomeWindow(line.transactionDate, window)) continue;
    const abs = Math.abs(line.deltaMinor);
    if (line.type === 'income') {
      incomeMinor += abs;
      incomeCount += 1;
    } else if (line.type === 'expense') {
      expenseMinor += abs;
      expenseCount += 1;
    } else {
      transferMinor += abs;
      transferCount += 1;
    }
  }

  return {
    incomeMinor,
    incomeCount,
    expenseMinor,
    expenseCount,
    transferMinor: Math.round(transferMinor / 2),
    transferCount: Math.round(transferCount / 2),
  };
}
