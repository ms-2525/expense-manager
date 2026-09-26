/**
 * Map AnalysisLine → Global ledger card item.
 * Account path + archived pill flags come from
 * {@link globalListAccountPresentation} — same helper as global / catch-up.
 */

import {
  analysisFormToCashflowDisplayMinor,
  analysisLineCashflowMinor,
  type AnalysisLine,
} from '@/domain/analysis';
import {
  globalListAccountPresentation,
  type GlobalListAccountMeta,
} from '@/domain/transactions';
import type { GlobalLedgerCardItem } from '@/ui/components/GlobalTransactionLedgerCard';

function analysisAccountMeta(
  name: string | null,
  icon: string | null,
  type: string | null,
  archived: boolean | undefined,
): GlobalListAccountMeta | null {
  if (name == null && icon == null && type == null && archived !== true) {
    return null;
  }
  return {
    name: name ?? '',
    icon,
    type,
    isArchived: archived === true,
  };
}

/**
 * Build global ledger-card props from a flattened analysis line.
 * Amount sign follows cash-flow scope: portfolio = Global list; account = ledger.
 */
export function analysisLineToLedgerCard(
  line: AnalysisLine,
  accountFilterId: string | null = null,
): GlobalLedgerCardItem {
  const amountMinor =
    accountFilterId != null
      ? analysisLineCashflowMinor(line, accountFilterId)
      : analysisFormToCashflowDisplayMinor(line.type, line.amountMinor);
  const isTransfer = line.type === 'transfer';
  const primary = analysisAccountMeta(
    line.accountName,
    line.accountIcon,
    line.accountType,
    line.accountArchived,
  );
  const counter = analysisAccountMeta(
    line.counterAccountName,
    line.counterAccountIcon,
    line.counterAccountType,
    line.counterAccountArchived,
  );
  const accounts = globalListAccountPresentation(
    line.type,
    line.type === 'income' ? null : line.accountId,
    line.type === 'expense' ? null : isTransfer
      ? line.counterAccountId
      : line.accountId,
    line.type === 'income' ? null : primary,
    line.type === 'expense' ? null : isTransfer ? counter : primary,
  );

  return {
    type: line.type,
    remarks: line.remarks,
    categoryName: isTransfer ? null : line.categoryName,
    subcategoryName: isTransfer ? null : line.subcategoryName,
    categoryIcon: isTransfer ? null : line.categoryIcon,
    subcategoryIcon: isTransfer ? null : line.subcategoryIcon,
    categoryIsInvestment:
      !isTransfer && line.categoryIsInvestment === true,
    payeeName: line.payeeName,
    paymentModeName: line.paymentModeName,
    cashbackPercentBp: line.cashbackPercentBp,
    rewardPointValuePaise: line.rewardPointValuePaise,
    tagNames: line.tagNames,
    amountMinor,
    status: line.status,
    isReconciled: line.isReconciled,
    bankCheckTick: line.bankCheckTick === true,
    isLinked: line.isLinked,
    hasAttachment: line.hasAttachment,
    accountLabel: accounts.accountLabel,
    accountIcon: accounts.accountIcon,
    accountType: accounts.accountType,
    accountToIcon: accounts.accountToIcon,
    accountToType: accounts.accountToType,
    outflowAccountName: accounts.outflowAccountName,
    inflowAccountName: accounts.inflowAccountName,
    accountArchived: accounts.accountArchived,
    accountToArchived: accounts.accountToArchived,
  };
}
