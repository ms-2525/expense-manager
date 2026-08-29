/**
 * Residual leftover matching — the only place this rule lives.
 * `project` and parked `wouldExceedBudgets` both call these helpers.
 *
 * `fillAmountMinor` window: subtract only slices that overlap this box.
 * Pass no window when the parent itself is not in force (before start /
 * after end) — otherwise leftover fill jumps to the full parent amount.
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

/** Inner leftover card only when some typed amount remains for unbudgeted subs. */
export function budgetShowsLeftoverInnerCard(
  leftoverFillMinor: number,
): boolean {
  return leftoverFillMinor > 0;
}

/**
 * Named slices use the whole parent amount → leftover card is hidden and
 * parent Spent / Remaining / % follow those slices only (not other subs).
 */
export function parentSpentFollowsBudgetedSlicesOnly(
  hasSlices: boolean,
  leftoverFillMinor: number,
): boolean {
  return hasSlices && !budgetShowsLeftoverInnerCard(leftoverFillMinor);
}

/** True when the line belongs to a named slice of this parent. */
export function lineMatchesAnyBudgetedSlice(
  line: BudgetSpendLine,
  parent: BudgetProjectInput,
  definitions: readonly BudgetProjectInput[],
): boolean {
  for (const row of definitions) {
    if (row.parentBudgetId !== parent.id) continue;
    if (lineMatchesCard(line, row, definitions)) return true;
  }
  return false;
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

/** Parent envelope: every posting on that category, including sliced subs. Used when leftover fill > 0 or there are no slices. */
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
