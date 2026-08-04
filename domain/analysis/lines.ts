/**
 * Analysis line — one transaction flattened for analysis bucketing.
 * Pure domain type; storage layer produces these from transaction rows + master names.
 */

import type { TransactionType } from '@/domain/transactions';

// Re-export for convenience
export { todayIsoLocal } from '@/domain/dates';

export type AnalysisLine = {
  transactionId: string;
  transactionDate: string;
  type: TransactionType;
  /** Always positive magnitude (the amount for I/E/T; not net or signed). */
  amountMinor: number;
  /**
   * Primary account for this line:
   * - expense / transfer outflow → outflow account
   * - income → inflow account
   */
  accountId: string | null;
  accountName: string | null;
  accountIcon: string | null;
  accountType: string | null;
  /**
   * Other side of a transfer (inflow when accountId is outflow).
   * Null for income/expense. Used so single-account filters include both
   * ends of a transfer without double-emitting lines.
   */
  counterAccountId: string | null;
  counterAccountName: string | null;
  counterAccountIcon: string | null;
  counterAccountType: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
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
  /** True when this txn is a link child or a parent with children. */
  isLinked: boolean;
  isReconciled: boolean;
  cashbackPercentBp: number;
  status: 'manual' | 'recurring' | 'sms' | 'excel_import';
  /** True when the txn has at least one file attachment. */
  hasAttachment: boolean;
};

/** True when this line touches the given account (primary or transfer counterparty). */
export function lineTouchesAccount(
  line: AnalysisLine,
  accountId: string,
): boolean {
  return line.accountId === accountId || line.counterAccountId === accountId;
}

export type AnalysisTotals = {
  incomeMinor: number;
  incomeCount: number;
  expenseMinor: number;
  expenseCount: number;
  transferMinor: number;
  transferCount: number;
};

export function emptyAnalysisTotals(): AnalysisTotals {
  return {
    incomeMinor: 0,
    incomeCount: 0,
    expenseMinor: 0,
    expenseCount: 0,
    transferMinor: 0,
    transferCount: 0,
  };
}

/**
 * Transfer rule: at portfolio level (All accounts), transfer card shows 0.
 * At single-account level, transfer volume is real.
 */
export function computeTransferTotals(
  lines: readonly AnalysisLine[],
  accountId: string | null,
): AnalysisTotals {
  const totals = emptyAnalysisTotals();
  for (const line of lines) {
    if (line.type === 'income') {
      totals.incomeMinor += line.amountMinor;
      totals.incomeCount += 1;
    } else if (line.type === 'expense') {
      totals.expenseMinor += line.amountMinor;
      totals.expenseCount += 1;
    } else if (line.type === 'transfer') {
      totals.transferMinor += line.amountMinor;
      totals.transferCount += 1;
    }
  }
  if (accountId === null) {
    // All accounts → portfolio cancel-out
    totals.transferMinor = 0;
    totals.transferCount = 0;
  }
  return totals;
}
