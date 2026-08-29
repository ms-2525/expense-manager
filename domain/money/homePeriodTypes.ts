/**
 * Home-period line + flow-total shapes.
 * Shared so cashflowScope and homePeriodSummary do not import each other
 * (Metro require-cycle warning → uninitialized values).
 */

export type HomePeriodStatLine = {
  accountId: string;
  type: 'income' | 'expense' | 'transfer';
  deltaMinor: number;
  transactionDate: string;
  /** Live category flag (expense only); missing/false = lifestyle expense. */
  categoryIsInvestment?: boolean;
  /** Optional — unique transfer legs when present (portfolio volume). */
  transactionId?: string;
};

export type HomePeriodFlowTotals = {
  incomeMinor: number;
  incomeCount: number;
  expenseMinor: number;
  expenseCount: number;
  investmentMinor: number;
  investmentCount: number;
  /** Signed net (account scope); portfolio keeps 0 — legs cancel. */
  transferMinor: number;
  transferCount: number;
  /**
   * Display transfer volume. Portfolio widget: one-way (outbound + unmatched
   * inbound). Account Home card: abs(signed net of this account’s transfer legs).
   */
  transferVolumeMinor: number;
};

export function emptyHomePeriodFlowTotals(): HomePeriodFlowTotals {
  return {
    incomeMinor: 0,
    incomeCount: 0,
    expenseMinor: 0,
    expenseCount: 0,
    investmentMinor: 0,
    investmentCount: 0,
    transferMinor: 0,
    transferCount: 0,
    transferVolumeMinor: 0,
  };
}
