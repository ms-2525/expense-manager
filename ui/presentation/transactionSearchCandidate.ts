/**
 * Search row → domain candidate (ids + master names for text search).
 * Shared by Search host and Apply cashback %.
 */

import type { TransactionSearchCandidate } from '@/domain/transactions';
import type { GlobalRecentTransaction } from '@/storage/local';

export function transactionSearchCandidateFromRow(
  row: GlobalRecentTransaction,
  archivedAccountIds: ReadonlySet<string>,
): TransactionSearchCandidate {
  const outflowArchived =
    row.outflowAccountId != null && archivedAccountIds.has(row.outflowAccountId);
  const inflowArchived =
    row.inflowAccountId != null && archivedAccountIds.has(row.inflowAccountId);
  return {
    id: row.id,
    displayId: row.displayId,
    transactionDate: row.transactionDate,
    type: row.type,
    remarks: row.remarks,
    amountMinor: row.amountMinor,
    outflowAccountId: row.outflowAccountId,
    inflowAccountId: row.inflowAccountId,
    categoryId: row.categoryId,
    subcategoryId: row.subcategoryId,
    payeeId: row.payeeId,
    paymentModeId: row.paymentModeId,
    linkedTransactionId: row.linkedTransactionId,
    isReconciled: row.isReconciled,
    status: row.status,
    tagIds: row.tagIds,
    categoryIsInvestment: row.categoryIsInvestment,
    touchesArchivedAccount: outflowArchived || inflowArchived,
    cashbackPercentBp: row.cashbackPercentBp,
    outflowAccountName: row.outflowAccountName,
    inflowAccountName: row.inflowAccountName,
    categoryName: row.categoryName,
    subcategoryName: row.subcategoryName,
    payeeName: row.payeeName,
    paymentModeName: row.paymentModeName,
    tagNames: row.tagNames,
  };
}
