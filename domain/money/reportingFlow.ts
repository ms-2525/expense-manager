/**
 * Shared reporting SSOT — classify txn lines into presentation flow buckets
 * and fold form-signed totals (Home + Analysis must both call this).
 *
 * Product locks: E1 identity, R1 negatives stay in investment, presentation-only
 * (storage type remains income | expense | transfer).
 */

export type ReportingTxnType = 'income' | 'expense' | 'transfer';

/** Presentation flow after investment split (not a stored transaction type). */
export type ReportingFlow = 'income' | 'expense' | 'investment' | 'transfer';

/**
 * Minimal line shape for the fold. Adapters map Home/Analysis rows → this.
 * amountMinor is **form-signed**: expense spend +, refund −; income as entered;
 * transfer as entered (callers undouble portfolio transfers if needed).
 */
export type ReportingFlowLine = {
  type: ReportingTxnType;
  amountMinor: number;
  /** True when the line’s category has is_investment (expense only meaningful). */
  categoryIsInvestment?: boolean;
};

export type ReportingFlowTotals = {
  incomeMinor: number;
  incomeCount: number;
  expenseMinor: number;
  expenseCount: number;
  investmentMinor: number;
  investmentCount: number;
  transferMinor: number;
  transferCount: number;
};

export function emptyReportingFlowTotals(): ReportingFlowTotals {
  return {
    incomeMinor: 0,
    incomeCount: 0,
    expenseMinor: 0,
    expenseCount: 0,
    investmentMinor: 0,
    investmentCount: 0,
    transferMinor: 0,
    transferCount: 0,
  };
}

/**
 * Classify a transaction for reporting presentation.
 * expense + investment flag → investment; else type as-is.
 * Income/transfer ignore the flag.
 */
export function classifyReportingFlow(
  txnType: ReportingTxnType,
  categoryIsInvestment: boolean | undefined | null,
): ReportingFlow {
  if (txnType === 'expense' && categoryIsInvestment === true) {
    return 'investment';
  }
  return txnType;
}

/**
 * Fold form-signed lines into I / E / Inv / T minors + counts.
 * E1: for expense-type lines only,
 *   expenseMinor + investmentMinor === sum(amountMinor of those lines).
 * R1: negative expense on investment reduces investment, never income.
 */
export function foldReportingFlowTotals(
  lines: readonly ReportingFlowLine[],
): ReportingFlowTotals {
  const totals = emptyReportingFlowTotals();
  for (const line of lines) {
    const flow = classifyReportingFlow(
      line.type,
      line.categoryIsInvestment === true,
    );
    if (flow === 'income') {
      totals.incomeMinor += line.amountMinor;
      totals.incomeCount += 1;
    } else if (flow === 'expense') {
      totals.expenseMinor += line.amountMinor;
      totals.expenseCount += 1;
    } else if (flow === 'investment') {
      totals.investmentMinor += line.amountMinor;
      totals.investmentCount += 1;
    } else {
      totals.transferMinor += line.amountMinor;
      totals.transferCount += 1;
    }
  }
  return totals;
}

/** True when a line belongs to the selected presentation flow. */
export function reportingLineMatchesFlow(
  line: ReportingFlowLine,
  flow: ReportingFlow,
): boolean {
  return (
    classifyReportingFlow(line.type, line.categoryIsInvestment === true) ===
    flow
  );
}
