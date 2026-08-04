/**
 * Map AnalysisLine → Global ledger card item.
 * Top spends, Transfers, and the drill sheet stay in lockstep with Global
 * Transactions via {@link GlobalTransactionLedgerCard}.
 */

import type { AnalysisLine } from '@/domain/analysis';
import { cashFlowListSignedAmountMinor } from '@/domain/transactions';
import type { GlobalLedgerCardItem } from '@/ui/components/GlobalTransactionLedgerCard';

/**
 * Build global ledger-card props from a flattened analysis line.
 * Transfer path uses primary → counterparty labels (global-list style).
 */
export function analysisLineToLedgerCard(
  line: AnalysisLine,
): GlobalLedgerCardItem {
  const amountMinor = cashFlowListSignedAmountMinor(line.type, line.amountMinor);
  const isTransfer = line.type === 'transfer';

  return {
    type: line.type,
    remarks: line.remarks,
    categoryName: isTransfer ? null : line.categoryName,
    subcategoryName: isTransfer ? null : line.subcategoryName,
    categoryIcon: isTransfer ? null : line.categoryIcon,
    subcategoryIcon: isTransfer ? null : line.subcategoryIcon,
    payeeName: line.payeeName,
    paymentModeName: line.paymentModeName,
    cashbackPercentBp: line.cashbackPercentBp,
    tagNames: line.tagNames,
    amountMinor,
    status: line.status,
    isReconciled: line.isReconciled,
    isLinked: line.isLinked,
    hasAttachment: line.hasAttachment,
    accountLabel: line.accountName ?? '',
    accountIcon: line.accountIcon,
    accountType: line.accountType,
    accountToIcon: isTransfer ? line.counterAccountIcon : null,
    accountToType: isTransfer ? line.counterAccountType : null,
    outflowAccountName: isTransfer ? line.accountName : null,
    inflowAccountName: isTransfer ? line.counterAccountName : null,
  };
}
