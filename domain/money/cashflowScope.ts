/**
 * Cash-flow scope SSOT — portfolio (Rule A) vs account (Rule B).
 * + green inflow / − red outflow; portfolio zeros transfer net & neutralizes transfer rows.
 */

import {
  isoDateInHomeWindow,
  type HomePeriodWindow,
} from '@/domain/dates/homePeriod';
import {
  cashFlowListSignedAmountMinor,
  type TransactionType,
} from '@/domain/transactions';

import {
  aggregateAccountPeriodStats,
  summarizeLedgerLines,
  type LedgerPeriodTotals,
} from './ledgerPeriodStats';
import {
  emptyHomePeriodFlowTotals,
  type HomePeriodFlowTotals,
  type HomePeriodStatLine,
} from './homePeriodSummary';

/** Portfolio = all accounts; account = one account ledger perspective. */
export type CashflowScope = 'portfolio' | 'account';

export type LedgerListScope = 'global' | 'account';

export function cashflowScopeToLedgerListScope(
  scope: CashflowScope,
): LedgerListScope {
  return scope === 'portfolio' ? 'global' : 'account';
}

export function ledgerListScopeToCashflowScope(
  scope: LedgerListScope,
): CashflowScope {
  return scope === 'global' ? 'portfolio' : 'account';
}

/** List-line cash-flow sign from type + primary (form) amount. */
export function cashflowListLineMinor(
  type: TransactionType,
  primaryAmountMinor: number,
): number {
  return cashFlowListSignedAmountMinor(type, primaryAmountMinor);
}

/** Portfolio scope: transfer rows are unsigned grey (no +/− on card). */
export function cashflowTransferNeutral(
  scope: CashflowScope,
  type: TransactionType,
): boolean {
  return scope === 'portfolio' && type === 'transfer';
}

function ledgerTotalsToHomeFlow(
  totals: LedgerPeriodTotals,
): HomePeriodFlowTotals {
  return {
    incomeMinor: totals.incomeMinor,
    incomeCount: totals.incomeCount,
    expenseMinor: totals.expenseMinor,
    expenseCount: totals.expenseCount,
    investmentMinor: totals.investmentMinor,
    investmentCount: totals.investmentCount,
    transferMinor: totals.transferMinor,
    transferCount: totals.transferCount,
    transferVolumeMinor: Math.abs(totals.transferMinor),
  };
}

/** Sum outbound transfer legs in window (portfolio one-way volume). */
function portfolioTransferVolumeMinor(
  lines: readonly HomePeriodStatLine[],
): number {
  let volume = 0;
  for (const line of lines) {
    if (line.type === 'transfer' && line.deltaMinor < 0) {
      volume += -line.deltaMinor;
    }
  }
  return volume;
}

/**
 * Period I / E / Inv / T for Home widgets — signed cash-flow minors.
 * Portfolio: transferMinor 0, transferVolumeMinor = outbound leg sum,
 * transferCount = unique transfer txns (legs ÷ 2).
 * Account: same math as account ledger period stats for that account.
 */
export function cashflowPeriodTotalsFromHomeLines(
  scope: CashflowScope,
  lines: readonly HomePeriodStatLine[],
  window: HomePeriodWindow,
  accountId?: string,
): HomePeriodFlowTotals {
  if (scope === 'account') {
    if (!accountId) return emptyHomePeriodFlowTotals();
    return ledgerTotalsToHomeFlow(
      aggregateAccountPeriodStats(lines, accountId, window),
    );
  }

  const inWindow = lines.filter((line) =>
    isoDateInHomeWindow(line.transactionDate, window),
  );
  const totals = summarizeLedgerLines(
    inWindow.map((line) => ({
      type: line.type,
      deltaMinor: line.type === 'transfer' ? 0 : line.deltaMinor,
      categoryIsInvestment: line.categoryIsInvestment,
    })),
  );
  return {
    incomeMinor: totals.incomeMinor,
    incomeCount: totals.incomeCount,
    expenseMinor: totals.expenseMinor,
    expenseCount: totals.expenseCount,
    investmentMinor: totals.investmentMinor,
    investmentCount: totals.investmentCount,
    transferMinor: 0,
    transferCount: Math.round(totals.transferCount / 2),
    transferVolumeMinor: portfolioTransferVolumeMinor(inWindow),
  };
}
