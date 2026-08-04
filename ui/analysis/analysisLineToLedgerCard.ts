/**
 * Map AnalysisLine → TransactionLedgerCard props.
 * Single place for sign, masters, and account path so Top spends,
 * Transfers, and the drill sheet stay in lockstep with Global Transactions.
 */

import type { AnalysisLine } from '@/domain/analysis';
import { cashFlowListSignedAmountMinor } from '@/domain/transactions';
import type { TransactionLedgerCardLine } from '@/ui/components/TransactionLedgerCard';

export type AnalysisLedgerCardModel = {
  line: TransactionLedgerCardLine;
  /** Signed amount for display (expense negative, income positive). */
  amountMinor: number;
  accountLabel: string | null;
  accountToLabel: string | null;
};

/**
 * Build ledger-card props from a flattened analysis line.
 * Transfer path uses primary → counterparty labels (global-list style).
 */
export function analysisLineToLedgerCard(
  line: AnalysisLine,
): AnalysisLedgerCardModel {
  // Analysis stores primary (form) amount; apply shared cash-flow sign.
  const amountMinor = cashFlowListSignedAmountMinor(line.type, line.amountMinor);
  const isTransfer = line.type === 'transfer';

  return {
    line: {
      type: line.type,
      remarks: line.remarks,
      categoryName: isTransfer ? null : line.categoryName,
      subcategoryName: isTransfer ? null : line.subcategoryName,
      categoryIcon: isTransfer ? null : line.categoryIcon,
      subcategoryIcon: isTransfer ? null : line.subcategoryIcon,
      payeeName: line.payeeName,
      paymentModeName: line.paymentModeName,
      cashbackPercentBp: null,
      counterpartyAccountName: line.counterAccountName,
      // Expense/income: match amount. Transfer: negative delta for “outflow” title fallback.
      deltaMinor: isTransfer ? -line.amountMinor : amountMinor,
      status: null,
      isLinked: line.isLinked,
    },
    amountMinor,
    accountLabel: line.accountName,
    accountToLabel: isTransfer ? line.counterAccountName : null,
  };
}
