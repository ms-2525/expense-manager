/**
 * Residual leftover matching — the only place this rule lives.
 * `project` and parked `wouldExceedBudgets` both call these helpers.
 */

import type {
  BudgetDefinition,
  BudgetFlow,
  BudgetProjectInput,
  BudgetSpendLine,
} from './types';

export function sliceSubIdsForParent(
  definitions: readonly BudgetDefinition[],
  parentId: string,
): Set<string> {
  const ids = new Set<string>();
  for (const row of definitions) {
    if (row.parentBudgetId === parentId && row.subcategoryId) {
      ids.add(row.subcategoryId);
    }
  }
  return ids;
}

export function fillAmountMinor(
  card: BudgetDefinition,
  definitions: readonly BudgetDefinition[],
): number {
  if (card.subcategoryId) return card.amountMinor;
  let sliceSum = 0;
  for (const row of definitions) {
    if (row.parentBudgetId === card.id) {
      sliceSum += row.amountMinor;
    }
  }
  return card.amountMinor - sliceSum;
}

export function lineMatchesKind(
  line: BudgetSpendLine,
  flow: BudgetFlow,
): boolean {
  if (line.type === 'transfer') return false;
  if (flow === 'income') return line.type === 'income';
  if (line.type !== 'expense') return false;
  if (flow === 'investment') return line.categoryIsInvestment;
  return !line.categoryIsInvestment;
}

export function lineMatchesCard(
  line: BudgetSpendLine,
  card: BudgetProjectInput,
  sliceSubIds: ReadonlySet<string>,
): boolean {
  if (line.categoryId !== card.categoryId) return false;
  if (!lineMatchesKind(line, card.flow)) return false;
  if (card.subcategoryId) {
    return line.subcategoryId === card.subcategoryId;
  }
  if (line.subcategoryId != null && sliceSubIds.has(line.subcategoryId)) {
    return false;
  }
  return true;
}
