/**
 * Budget row shape and grains. Domain stays pure — no SQLite, no React.
 */

export const BUDGET_GRAINS = [
  'day',
  'week',
  'month',
  'quarter',
  'half-year',
  'year',
] as const;

export type BudgetGrain = (typeof BUDGET_GRAINS)[number];

export function isBudgetGrain(value: string): value is BudgetGrain {
  return (BUDGET_GRAINS as readonly string[]).includes(value);
}

/** Stored wayfinder card (parent or sub). Names are joined live, not stored. */
export type BudgetDefinition = {
  id: string;
  categoryId: string;
  subcategoryId: string | null;
  parentBudgetId: string | null;
  grain: BudgetGrain;
  /** Typed amount in integer minor units (paise). */
  amountMinor: number;
  startIso: string;
  /** Null = open-ended. */
  endIso: string | null;
};

/** Live-joined tab. Not stored on the row. */
export type BudgetFlow = 'expense' | 'income' | 'investment';

export type BudgetProjectInput = BudgetDefinition & {
  flow: BudgetFlow;
  name: string;
};

/** Fields `project` reads from an Analysis line — not a second product line type. */
export type BudgetSpendLine = {
  transactionDate: string;
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  categoryId: string | null;
  subcategoryId: string | null;
  categoryIsInvestment: boolean;
};

export type BudgetWindow = {
  grain: BudgetGrain;
  startIso: string;
  endIso: string;
};

export type BudgetBarTone =
  | 'under'
  | 'close'
  | 'over'
  | 'behind'
  | 'cleared';

export type BudgetProjection = {
  id: string;
  categoryId: string;
  flow: BudgetFlow;
  name: string;
  parentBudgetId: string | null;
  grain: BudgetGrain;
  active: boolean;
  spentMinor: number;
  fillAmountMinor: number;
  totalAmountMinor: number;
  remainingMinor: number;
  percent: number | null;
  tone: BudgetBarTone | null;
  startIso: string;
  endIso: string | null;
  clipStartIso: string | null;
  clipEndIso: string | null;
};

export type BudgetSortedGroup = {
  parent: BudgetProjection;
  children: BudgetProjection[];
};

export type BudgetBox = {
  grain: BudgetGrain;
  startIso: string;
  endIso: string;
  label: string;
  range: string;
};
