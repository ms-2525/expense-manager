/**
 * Map a single-account ledger line to AnalysisLine for statement drills.
 * Same primary/counterparty rules as storage `listAnalysisLines`.
 */

import { analysisDateOnly, type AnalysisLine } from '@/domain/analysis';
import type { TransactionType } from '@/domain/transactions';
import { resolveRewardPointValuePaise } from '@/features/rewardConversion';

export type StatementAnalysisAccount = {
  id: string;
  name: string;
  icon: string | null;
  type: string | null;
  isArchived: boolean;
};

export type StatementAnalysisLedgerLine = {
  id: string;
  transactionDate: string;
  type: TransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryIsInvestment: boolean;
  subcategoryId: string | null;
  subcategoryName: string | null;
  subcategoryIcon: string | null;
  paymentModeId: string | null;
  paymentModeName: string | null;
  payeeId: string | null;
  payeeName: string | null;
  tagIds: string[];
  tagNames: string[];
  remarks: string | null;
  isLinked: boolean;
  isReconciled: boolean;
  /** Matching saved bank day tick reason from the account ledger line. */
  bankCheckTick?: boolean;
  cashbackPercentBp: number | null;
  /** Card point value snapshot (paise per point; 100 = neutral ₹1.00). */
  rewardPointValuePaise: number;
  status: AnalysisLine['status'];
  hasAttachment: boolean;
  counterpartyAccountName: string | null;
  counterpartyAccountIcon: string | null;
  counterpartyAccountType: string | null;
  counterpartyAccountArchived: boolean;
};

function metaForAccount(
  id: string | null,
  statementAccount: StatementAnalysisAccount,
  line: StatementAnalysisLedgerLine,
): {
  name: string | null;
  icon: string | null;
  type: string | null;
  archived: boolean;
} {
  if (!id) {
    return { name: null, icon: null, type: null, archived: false };
  }
  if (id === statementAccount.id) {
    return {
      name: statementAccount.name,
      icon: statementAccount.icon,
      type: statementAccount.type,
      archived: statementAccount.isArchived,
    };
  }
  return {
    name: line.counterpartyAccountName,
    icon: line.counterpartyAccountIcon,
    type: line.counterpartyAccountType,
    archived: line.counterpartyAccountArchived,
  };
}

export function accountLedgerLineToAnalysisLine(
  line: StatementAnalysisLedgerLine,
  account: StatementAnalysisAccount,
): AnalysisLine {
  const isTransfer = line.type === 'transfer';
  const amountMinor = isTransfer
    ? line.transferAmountMinor
    : line.type === 'income'
      ? line.incomeAmountMinor
      : line.expenseAmountMinor;
  const accountId =
    isTransfer || line.type === 'expense'
      ? line.outflowAccountId
      : line.inflowAccountId;
  const counterAccountId = isTransfer ? line.inflowAccountId : null;
  const primary = metaForAccount(accountId, account, line);
  const counter = metaForAccount(counterAccountId, account, line);
  const catId = isTransfer ? null : line.categoryId;
  const subId = isTransfer ? null : line.subcategoryId;

  return {
    transactionId: line.id,
    transactionDate: analysisDateOnly(line.transactionDate),
    type: line.type,
    amountMinor,
    accountId,
    accountName: primary.name,
    accountIcon: primary.icon,
    accountType: primary.type,
    accountArchived: primary.archived,
    counterAccountId,
    counterAccountName: counter.name,
    counterAccountIcon: counter.icon,
    counterAccountType: counter.type,
    counterAccountArchived: counter.archived,
    categoryId: catId,
    categoryName: isTransfer ? null : line.categoryName,
    categoryIcon: isTransfer ? null : line.categoryIcon,
    categoryIsInvestment: isTransfer ? false : line.categoryIsInvestment,
    subcategoryId: subId,
    subcategoryName: isTransfer ? null : line.subcategoryName,
    subcategoryIcon: isTransfer ? null : line.subcategoryIcon,
    paymentModeId: line.paymentModeId,
    paymentModeName: line.paymentModeName,
    payeeId: line.payeeId,
    payeeName: line.payeeName,
    tagIds: line.tagIds,
    tagNames: line.tagNames,
    remarks: line.remarks,
    isLinked: line.isLinked,
    isReconciled: line.isReconciled,
    bankCheckTick: line.bankCheckTick === true,
    cashbackPercentBp: line.cashbackPercentBp,
    rewardPointValuePaise: resolveRewardPointValuePaise(
      line.rewardPointValuePaise,
    ),
    status: line.status,
    hasAttachment: line.hasAttachment,
  };
}
