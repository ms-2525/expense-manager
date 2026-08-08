/**
 * Analysis line — one transaction flattened for analysis bucketing.
 * Pure domain type; storage layer produces these from transaction rows + master names.
 */

import { globalListDayDeltaMinor } from '@/domain/money';
import {
  cashFlowListSignedAmountMinor,
  type TransactionType,
} from '@/domain/transactions';

// Re-export for convenience
export { todayIsoLocal } from '@/domain/dates';

export type AnalysisLine = {
  transactionId: string;
  transactionDate: string;
  type: TransactionType;
  /**
   * Primary form amount in minor units (signed OK).
   * Expense refunds are negative; income / transfer use entered sign.
   * Cash-flow polarity uses {@link analysisLineCashflowMinor}.
   */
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

/**
 * Cash-flow delta for calendar / day nets (+ inflow / − outflow).
 *
 * **Same signing as Global Transactions** ({@link cashFlowListSignedAmountMinor}):
 * expense spend → −, refund → +, income/transfer as entered.
 *
 * Transfers:
 * - Portfolio (`accountId` null): 0 via {@link globalListDayDeltaMinor}
 *   (same multi-account day-header rule as the Global list).
 * - Single account: −out / +in (analysis primary = outflow side).
 */
export function analysisLineCashflowMinor(
  line: AnalysisLine,
  accountId: string | null,
): number {
  if (line.type === 'transfer') {
    if (accountId == null) {
      return globalListDayDeltaMinor(
        'transfer',
        cashFlowListSignedAmountMinor('transfer', line.amountMinor),
      );
    }
    if (line.accountId === accountId) {
      return cashFlowListSignedAmountMinor('transfer', -line.amountMinor);
    }
    if (line.counterAccountId === accountId) {
      return cashFlowListSignedAmountMinor('transfer', line.amountMinor);
    }
    return 0;
  }
  return cashFlowListSignedAmountMinor(line.type, line.amountMinor);
}

/**
 * Form aggregate → cash-flow display minor for Analysis chips/matrix/rankings.
 * Delegates to the Global list SSOT — do not reimplement as `flow === 'expense' ? -x : x`.
 */
export function analysisFormToCashflowDisplayMinor(
  flow: TransactionType,
  formAmountMinor: number,
): number {
  return cashFlowListSignedAmountMinor(flow, formAmountMinor);
}

/**
 * Civil calendar date only (YYYY-MM-DD). Storage should already be date-only;
 * slice defensively so comparisons never fail on a trailing time component.
 */
export function analysisDateOnly(iso: string): string {
  if (!iso) return iso;
  return iso.length >= 10 ? iso.slice(0, 10) : iso;
}

/** Inclusive ISO date-range membership (date-only, lexicographic). */
export function analysisDateInRange(
  isoDate: string,
  startIso: string,
  endIso: string,
): boolean {
  const d = analysisDateOnly(isoDate);
  const start = analysisDateOnly(startIso);
  const end = analysisDateOnly(endIso);
  return d >= start && d <= end;
}

/**
 * Largest |form amount| first (then newest date). Used by analysis drill
 * sheets so expense refunds (negative form) rank by size with spends.
 */
export function sortAnalysisLinesByAmountDesc(
  lines: readonly AnalysisLine[],
): AnalysisLine[] {
  return lines.slice().sort((a, b) => {
    const byMag = Math.abs(b.amountMinor) - Math.abs(a.amountMinor);
    if (byMag !== 0) return byMag;
    return b.transactionDate.localeCompare(a.transactionDate);
  });
}

export type CategoryPeriodLineFilter = {
  flow: 'expense' | 'income' | 'transfer';
  categoryId: string;
  /** When set, only this subcategory; when null/omitted, whole category. */
  subcategoryId?: string | null;
  startIso: string;
  endIso: string;
};

/** Filter I/E lines for a category (and optional sub) inside a period window. */
export function filterAnalysisLinesForCategoryPeriod(
  lines: readonly AnalysisLine[],
  filter: CategoryPeriodLineFilter,
): AnalysisLine[] {
  return lines.filter((l) => {
    if (l.type !== filter.flow) return false;
    if ((l.categoryId ?? '__others__') !== filter.categoryId) return false;
    if (
      filter.subcategoryId != null &&
      filter.subcategoryId !== '' &&
      l.subcategoryId !== filter.subcategoryId
    ) {
      return false;
    }
    if (
      !analysisDateInRange(l.transactionDate, filter.startIso, filter.endIso)
    ) {
      return false;
    }
    return true;
  });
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
 * Period I/E/T form totals (refunds net into expense/income sums).
 * Transfer rule: portfolio (All accounts) shows 0; single-account is real.
 *
 * Amounts are **form-signed** (expense spend +, refund −), not cash-flow
 * signed. UI multiplies expense by −1 for +in/−out display.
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
      // Do not abs — refunds reduce net expense.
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
