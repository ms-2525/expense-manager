/**
 * Per-transaction running balances for Excel export (PRD §14.4.1).
 * Balance is account-specific; transfers get both outflow and inflow after-values.
 */

import {
  computeRunningBalances,
  type AccountMoneyKind,
  type LedgerDeltaInput,
} from '@/domain/money';

export type ExportAccountBalanceInput = {
  id: string;
  openingBalanceMinor: number;
  isCreditCard: boolean;
};

export type ExportRunningBalanceMaps = {
  /** transaction id → balance of outflow account after this line */
  outflowBalanceAfterMinor: Map<string, number>;
  /** transaction id → balance of inflow account after this line */
  inflowBalanceAfterMinor: Map<string, number>;
  /** account id → final current balance (opening + ledger) */
  currentBalanceByAccountId: Map<string, number>;
};

function accountKind(isCreditCard: boolean): AccountMoneyKind {
  return isCreditCard ? 'credit_card' : 'asset';
}

/**
 * For each account, run the domain engine over the full ledger deltas,
 * then assign balance-after onto the matching side of each transaction.
 */
export function buildExportRunningBalanceMaps(
  accounts: readonly ExportAccountBalanceInput[],
  deltas: readonly LedgerDeltaInput[],
): ExportRunningBalanceMaps {
  const outflowBalanceAfterMinor = new Map<string, number>();
  const inflowBalanceAfterMinor = new Map<string, number>();
  const currentBalanceByAccountId = new Map<string, number>();

  const byId = new Map(deltas.map((d) => [d.id, d]));

  for (const acc of accounts) {
    const result = computeRunningBalances(
      acc.openingBalanceMinor,
      acc.id,
      accountKind(acc.isCreditCard),
      deltas,
    );
    currentBalanceByAccountId.set(acc.id, result.currentBalanceMinor);
    for (const line of result.lines) {
      const tx = byId.get(line.transactionId);
      if (!tx) continue;
      if (tx.outflowAccountId === acc.id) {
        outflowBalanceAfterMinor.set(line.transactionId, line.balanceAfterMinor);
      }
      if (tx.inflowAccountId === acc.id) {
        inflowBalanceAfterMinor.set(line.transactionId, line.balanceAfterMinor);
      }
    }
  }

  return {
    outflowBalanceAfterMinor,
    inflowBalanceAfterMinor,
    currentBalanceByAccountId,
  };
}
