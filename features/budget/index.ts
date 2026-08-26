/**
 * Budget / Wayfinder — per-category envelopes with leftover sub slices.
 * Discard: see ./README.md
 */

export {
  assertWrite,
  BUDGET_GRAINS,
  BUDGET_WRITE_ERROR_CODES,
  BudgetConstraintError,
  budgetBoxContaining,
  budgetBoxOffsetForIso,
  budgetCategoryFlow,
  buildBudgetBox,
  countBudgetsByFlow,
  fillAmountMinor,
  formatBudgetGrainLabel,
  isBudgetGrain,
  lineMatchesCard,
  lineMatchesKind,
  planChildDatesOnParentEdit,
  project,
  sliceSubIdsForParent,
  sortCards,
  wouldExceedBudgets,
  type BudgetBarTone,
  type BudgetBox,
  type BudgetDefinition,
  type BudgetFlow,
  type BudgetGrain,
  type BudgetProjectInput,
  type BudgetProjection,
  type BudgetSortedGroup,
  type BudgetSpendLine,
  type BudgetWindow,
  type BudgetWriteError,
  type BudgetWriteErrorCode,
  type BudgetWriteResult,
} from './domain';

export { BudgetPill } from './ui/BudgetPill';

export {
  getBudgetCreateStatements,
  BUDGET_TABLES,
} from './storage/tables';

export {
  investmentBudgetWarning,
  masterScopeBudgetWarning,
} from './ui/budgetSettingsCopy';

export {
  budgetWriteSchema,
  countBudgetsForCategory,
  countBudgetsForUser,
  createBudget,
  deleteAllBudgetsForUser,
  deleteBudget,
  deleteBudgetsForCategory,
  deleteBudgetsForSubcategory,
  getBudget,
  listBudgets,
  updateBudget,
  type BudgetRow,
  type BudgetWriteInput,
} from './storage/store';
