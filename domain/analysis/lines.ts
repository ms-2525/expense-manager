/**
 * Analysis line — one transaction flattened for analysis bucketing.
 * Pure domain type; storage layer produces these from transaction rows + master names.
 */

import {
  classifyReportingFlow,
  foldReportingFlowTotals,
  globalListDayDeltaMinor,
} from '@/domain/money';
import {
  cashFlowListSignedAmountMinor,
  type TransactionType,
} from '@/domain/transactions';
import { transactionTouchesArchivedAccount } from '@/domain/accounts';

// Re-export for convenience
export { todayIsoLocal } from '@/domain/dates';

/** Type-chip values — `all` means do not filter by presentation flow. */
export const ANALYSIS_FLOWS = [
  'all',
  'expense',
  'investment',
  'income',
  'transfer',
] as const;

/** Expense | Income | Transfer | Investment | All — presentation type chip. */
export type AnalysisFlow = (typeof ANALYSIS_FLOWS)[number];

export function isAnalysisFlow(
  value: string | null | undefined,
): value is AnalysisFlow {
  return value != null && (ANALYSIS_FLOWS as readonly string[]).includes(value);
}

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
  /** Primary account is archived — grey pill on Analysis lists. */
  accountArchived: boolean;
  /**
   * Other side of a transfer (inflow when accountId is outflow).
   * Null for income/expense. Used so single-account filters include both
   * ends of a transfer without double-emitting lines.
   */
  counterAccountId: string | null;
  counterAccountName: string | null;
  counterAccountIcon: string | null;
  counterAccountType: string | null;
  /** Transfer inflow account is archived. */
  counterAccountArchived: boolean;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  /** Live category flag (expense); false for income/transfer/missing. */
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
  /** True when this txn is a link child or a parent with children. */
  isLinked: boolean;
  isReconciled: boolean;
  /**
   * Bank check tick reason, carried only by account-scoped conversions
   * (statement drills). Global analysis lines leave it unset.
   */
  bankCheckTick?: boolean;
  /**
   * Basis points when a % is set (`0` = 0% applied).
   * `null` = no rate on the transaction (blank on the form).
   */
  cashbackPercentBp: number | null;
  /**
   * Card point value snapshot carried on the transaction (paise per point;
   * 100 = ₹1.00). Storage always maps it; default is neutral.
   */
  rewardPointValuePaise: number;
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

/** Hide-archived on: drop lines whose primary or transfer counterparty is archived. */
export function filterAnalysisLinesHiddenArchived(
  lines: readonly AnalysisLine[],
  hideArchivedAccounts: boolean,
): AnalysisLine[] {
  if (!hideArchivedAccounts) return [...lines];
  return lines.filter(
    (line) =>
      !transactionTouchesArchivedAccount(
        line.accountArchived,
        line.counterAccountArchived,
      ),
  );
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
 * Form amount → cash-flow minor via **Global list SSOT**
 * ({@link cashFlowListSignedAmountMinor}). Do not reimplement polarity.
 */
export function analysisFormToCashflowDisplayMinor(
  flow: TransactionType,
  formAmountMinor: number,
): number {
  return cashFlowListSignedAmountMinor(flow, formAmountMinor);
}

/**
 * One line’s contribution to Analysis math (matrix, rankings, period totals).
 * Same polarity as Global Transactions list cards — form amount is not used raw.
 */
export function analysisLineAggregateCashflowMinor(
  line: Pick<AnalysisLine, 'type' | 'amountMinor'>,
): number {
  return cashFlowListSignedAmountMinor(line.type, line.amountMinor);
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
    const byDate = b.transactionDate.localeCompare(a.transactionDate);
    if (byDate !== 0) return byDate;
    return a.transactionId.localeCompare(b.transactionId);
  });
}

export type CategoryPeriodLineFilter = {
  flow: AnalysisFlow;
  categoryId: string;
  /** When set, only this subcategory; when null/omitted, whole category. */
  subcategoryId?: string | null;
  startIso: string;
  endIso: string;
  /** Investments report — match outflow-only / inflow-only pill when set. */
  investmentView?: 'outflows' | 'inflows' | 'net';
};

/** Synthetic id for “No subcategory” matrix/filter bucket (not a master id). */
export const ANALYSIS_NONE_SUBCATEGORY_ID = '__none__';

/** Filter lines for a category (and optional sub) inside a period window. */
export function filterAnalysisLinesForCategoryPeriod(
  lines: readonly AnalysisLine[],
  filter: CategoryPeriodLineFilter,
): AnalysisLine[] {
  return lines.filter((l) => {
    if (!analysisLineMatchesFlow(l, filter.flow)) return false;
    if ((l.categoryId ?? '__others__') !== filter.categoryId) return false;
    if (filter.subcategoryId != null && filter.subcategoryId !== '') {
      if (filter.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID) {
        if (l.subcategoryId != null && l.subcategoryId !== '') return false;
      } else if (l.subcategoryId !== filter.subcategoryId) {
        return false;
      }
    }
    if (
      !analysisDateInRange(l.transactionDate, filter.startIso, filter.endIso)
    ) {
      return false;
    }
    if (
      filter.investmentView != null &&
      filter.investmentView !== 'net' &&
      filter.flow === 'investment'
    ) {
      const cf = analysisLineAggregateCashflowMinor(l);
      if (filter.investmentView === 'outflows' && cf >= 0) return false;
      if (filter.investmentView === 'inflows' && cf <= 0) return false;
    }
    return true;
  });
}

export type AnalysisTotals = {
  incomeMinor: number;
  incomeCount: number;
  expenseMinor: number;
  expenseCount: number;
  investmentMinor: number;
  investmentCount: number;
  transferMinor: number;
  transferCount: number;
};

/** True when line belongs to presentation flow (shared SSOT classifier). */
export function analysisLineMatchesFlow(
  line: Pick<AnalysisLine, 'type' | 'categoryIsInvestment'>,
  flow: AnalysisFlow,
): boolean {
  if (flow === 'all') return true;
  return (
    classifyReportingFlow(line.type, line.categoryIsInvestment === true) ===
    flow
  );
}

/**
 * Period I/E/Inv/T totals in **Global cash-flow** polarity.
 * Expense spend → negative; refund → positive; income as entered.
 * Transfer: portfolio (All accounts) amount + count 0; one account uses
 * {@link analysisLineCashflowMinor} (out − / in +) so Home/ledger Trf match.
 * Investment split uses {@link classifyReportingFlow} (presentation only).
 */
export function computeTransferTotals(
  lines: readonly AnalysisLine[],
  accountId: string | null,
): AnalysisTotals {
  // Fold cash-flow minors so E1 holds in cash-flow space:
  // expenseMinor + investmentMinor === sum(cf of expense-type lines).
  const folded = foldReportingFlowTotals(
    lines.map((line) => ({
      type: line.type,
      amountMinor: analysisLineCashflowMinor(line, accountId),
      categoryIsInvestment: line.categoryIsInvestment === true,
    })),
  );
  const totals: AnalysisTotals = {
    incomeMinor: folded.incomeMinor,
    incomeCount: folded.incomeCount,
    expenseMinor: folded.expenseMinor,
    expenseCount: folded.expenseCount,
    investmentMinor: folded.investmentMinor,
    investmentCount: folded.investmentCount,
    transferMinor: folded.transferMinor,
    transferCount: folded.transferCount,
  };
  if (accountId === null) {
    // All accounts → portfolio cancel-out (same as Global multi-account day rule)
    totals.transferMinor = 0;
    totals.transferCount = 0;
  }
  return totals;
}

/**
 * Portfolio net cash flow for a period: I + E + Inv (each already cash-flow signed).
 * Expense/investment spends are negative, so this equals Global “money in − money out”.
 */
export function analysisCashflowNetMinor(totals: AnalysisTotals): number {
  return (
    totals.incomeMinor + totals.expenseMinor + totals.investmentMinor
  );
}
