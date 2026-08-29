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

/** Strictly smaller boxes; `budgetPaceRows` also appends this card’s grain. */
export const BUDGET_PACE_GRAINS = ['day', 'week', 'month'] as const;
export type BudgetPaceGrain = (typeof BUDGET_PACE_GRAINS)[number];

export type BudgetPaceRow = {
  grain: BudgetGrain;
  label: string;
  budgetMinor: number;
  spentMinor: number;
  safeMinor: number;
  /** Caption under Budget / Spent / Safe — e.g. `(31 days)`, `(4 weeks)`. */
  budgetDivisor: string;
  spentDivisor: string;
  safeDivisor: string;
};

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
  /** Same-day walk order. Already on Analysis lines. No clock time. */
  transactionId: string;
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
  | 'exceeded'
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
  /** Derived leftover inner card — not a stored row. */
  isLeftover: boolean;
  /** Counted envelope (never below 0). Card Spent / % / remaining. */
  spentMinor: number;
  /** Plain signed net of matching lines. Brackets when it differs from Spent. */
  rawNetMinor: number;
  fillAmountMinor: number;
  totalAmountMinor: number;
  remainingMinor: number;
  percent: number | null;
  tone: BudgetBarTone | null;
  startIso: string;
  endIso: string | null;
  clipStartIso: string | null;
  clipEndIso: string | null;
  /** This grain + smaller; empty on inactive cards. */
  pace: BudgetPaceRow[];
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
