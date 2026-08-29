/**
 * Cash-flow scope SSOT — portfolio (Rule A) vs account (Rule B).
 * + green inflow / − red outflow; portfolio zeros transfer net & neutralizes transfer rows.
 */

import {
  isoDateInHomeWindow,
  type HomePeriodWindow,
} from '@/domain/dates/homePeriod';
import {
  aggregateAccountPeriodStats,
  summarizeLedgerLines,
  type LedgerPeriodTotals,
} from './ledgerPeriodStats';
import {
  emptyHomePeriodFlowTotals,
  type HomePeriodFlowTotals,
  type HomePeriodStatLine,
} from './homePeriodTypes';

/** Portfolio = all accounts; account = one account ledger perspective. */
export type CashflowScope = 'portfolio' | 'account';

export type LedgerListScope = 'global' | 'account';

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
    // Product: account Home Trf volume is abs(net of this account’s legs),
    // not outbound-leg sum. Portfolio uses portfolioTransferVolumeAndCount.
    transferVolumeMinor: Math.abs(totals.transferMinor),
  };
}

/**
 * Portfolio one-way transfer volume + unique txn count among included legs.
 * Volume = outbound + unmatched inbound (not sum of abs of both live legs).
 * Prefer unique-by-`transactionId`; without ids, max(outbound, inbound) totals.
 */
function portfolioTransferVolumeAndCount(
  lines: readonly HomePeriodStatLine[],
): { volume: number; count: number } {
  const xfers = lines.filter((line) => line.type === 'transfer');
  let volume = 0;
  let count = 0;
  const seenIds = new Set<string>();
  const unlabeled: HomePeriodStatLine[] = [];
  for (const line of xfers) {
    const id = line.transactionId?.trim();
    if (!id) {
      unlabeled.push(line);
      continue;
    }
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    volume += Math.abs(line.deltaMinor);
    count += 1;
  }

  if (unlabeled.length > 0) {
    let outbound = 0;
    let inbound = 0;
    let outboundCount = 0;
    let inboundCount = 0;
    for (const line of unlabeled) {
      if (line.deltaMinor < 0) {
        outbound += -line.deltaMinor;
        outboundCount += 1;
      } else if (line.deltaMinor > 0) {
        inbound += line.deltaMinor;
        inboundCount += 1;
      }
    }
    volume += Math.max(outbound, inbound);
    count += Math.max(outboundCount, inboundCount);
  }

  return { volume, count };
}

/**
 * Period I / E / Inv / T for Home widgets — signed cash-flow minors.
 * Portfolio: transferMinor 0, transferVolumeMinor = outbound + unmatched inbound,
 * transferCount = unique transfer txns among included legs.
 * Account: same I/E/Inv/T net as account ledger period stats; Trf volume =
 * abs(transferMinor) (product rule — not outbound-leg sum).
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
  const transfer = portfolioTransferVolumeAndCount(inWindow);
  return {
    incomeMinor: totals.incomeMinor,
    incomeCount: totals.incomeCount,
    expenseMinor: totals.expenseMinor,
    expenseCount: totals.expenseCount,
    investmentMinor: totals.investmentMinor,
    investmentCount: totals.investmentCount,
    transferMinor: 0,
    transferCount: transfer.count,
    transferVolumeMinor: transfer.volume,
  };
}
