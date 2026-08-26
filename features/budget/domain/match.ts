/**
 * Residual leftover matching — the only place this rule lives.
 * `project` and parked `wouldExceedBudgets` both call these helpers.
 */

import {
  budgetRangeContainsIso,
  budgetRangesOverlap,
} from './range';
import type {
  BudgetDefinition,
  BudgetFlow,
  BudgetProjectInput,
  BudgetSpendLine,
  BudgetWindow,
} from './types';

export function leftoverCardId(parentId: string): string {
  return `${parentId}::leftover`;
}

export function parentHasSliceRows(
  definitions: readonly BudgetDefinition[],
  parentId: string,
): boolean {
  for (const row of definitions) {
    if (row.parentBudgetId === parentId) return true;
  }
  return false;
}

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
  window?: BudgetWindow,
): number {
  if (card.subcategoryId) return card.amountMinor;
  let sliceSum = 0;
  for (const row of definitions) {
    if (row.parentBudgetId !== card.id) continue;
    if (
      window &&
      !budgetRangesOverlap(
        row.startIso,
        row.endIso,
        window.startIso,
        window.endIso,
      )
    ) {
      continue;
    }
    sliceSum += row.amountMinor;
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

/** Parent envelope: every posting on that category, including sliced subs. */
export function lineMatchesParentEnvelope(
  line: BudgetSpendLine,
  card: BudgetProjectInput,
): boolean {
  if (line.categoryId !== card.categoryId) return false;
  return lineMatchesKind(line, card.flow);
}

export function lineMatchesCard(
  line: BudgetSpendLine,
  card: BudgetProjectInput,
  definitions: readonly BudgetDefinition[],
): boolean {
  if (line.categoryId !== card.categoryId) return false;
  if (!lineMatchesKind(line, card.flow)) return false;
  if (card.subcategoryId) {
    return line.subcategoryId === card.subcategoryId;
  }
  if (line.subcategoryId == null) return true;
  for (const row of definitions) {
    if (row.parentBudgetId !== card.id) continue;
    if (row.subcategoryId !== line.subcategoryId) continue;
    if (
      budgetRangeContainsIso(line.transactionDate, row.startIso, row.endIso)
    ) {
      return false;
    }
  }
  return true;
}
