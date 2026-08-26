/**
 * Page category filter: one trigger chip opens a multi-select of categories
 * that already have budgets on this tab. Empty selection = show all.
 * Time view drops grain wells that have none of the picked categories.
 * Unfiltered empty wells stay (they still collapse).
 * Sheet boxes use the worst grain tone (red > amber > green).
 */

import type { FilterChipItem } from '@/ui/components/FilterChipStrip';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';

import type { BudgetCategoryBoard } from './budgetCategoryBoards';
import { worstBudgetChipTone } from './budgetGrainChipTone';

function chipEmoji(icon: string | null | undefined): string | undefined {
  return resolveMasterEmoji(icon) ?? undefined;
}

export const BUDGET_CATEGORY_FILTER_CHIP = 'categories';

export function resolveBudgetCategoryFilter(
  selected: readonly string[],
  boards: readonly { categoryId: string }[],
): string[] {
  const live = new Set(boards.map((board) => board.categoryId));
  return selected.filter((id) => live.has(id));
}

export function isBudgetCategoryFilterActive(
  selected: readonly string[],
): boolean {
  return selected.length > 0;
}

export function toggleBudgetCategoryFilter(
  selected: readonly string[],
  categoryId: string,
): string[] {
  if (selected.includes(categoryId)) {
    return selected.filter((id) => id !== categoryId);
  }
  return [...selected, categoryId];
}

export function buildBudgetCategoryFilterOptions(
  boards: readonly BudgetCategoryBoard[],
): FilterChipItem[] {
  return boards.map((board) => {
    const tone = worstBudgetChipTone(
      board.grains.map((slot) => slot.group.parent.tone),
    );
    const emoji = chipEmoji(board.icon);
    return {
      key: board.categoryId,
      label: board.name,
      tone,
      ...(emoji ? { emoji } : {}),
      accessibilityLabel: `${board.name}, ${tone}`,
    };
  });
}

export function buildBudgetCategoryFilterTrigger(
  boards: readonly BudgetCategoryBoard[],
  selected: readonly string[],
): FilterChipItem {
  const live = resolveBudgetCategoryFilter(selected, boards);
  const picked = live
    .map((id) => boards.find((board) => board.categoryId === id))
    .filter((board): board is BudgetCategoryBoard => board != null);
  const filtered = isBudgetCategoryFilterActive(live);
  const one = picked.length === 1 ? picked[0] : null;
  const oneEmoji = one ? chipEmoji(one.icon) : undefined;
  const names = picked.map((board) => board.name);
  const a11y =
    names.length === 0
      ? 'Categories. Tap to filter'
      : `Categories, ${names.join(', ')}. Tap to change`;
  return {
    key: BUDGET_CATEGORY_FILTER_CHIP,
    label: one?.name ?? 'Categories',
    tone: 'blue',
    ...(oneEmoji ? { emoji: oneEmoji } : {}),
    ...(picked.length > 1 ? { count: picked.length } : {}),
    selected: filtered,
    accessibilityLabel: a11y,
  };
}

export function filterBudgetBoardsByCategory(
  boards: readonly BudgetCategoryBoard[],
  selected: readonly string[],
): BudgetCategoryBoard[] {
  const live = resolveBudgetCategoryFilter(selected, boards);
  if (!isBudgetCategoryFilterActive(live)) return [...boards];
  const allow = new Set(live);
  return boards.filter((board) => allow.has(board.categoryId));
}

export function filterBudgetSectionsByCategory<
  T extends { groups: readonly { parent: { categoryId: string } }[] },
>(sections: readonly T[], selected: readonly string[]): T[] {
  if (!isBudgetCategoryFilterActive(selected)) return [...sections];
  const allow = new Set(selected);
  return sections
    .map((section) => ({
      ...section,
      groups: section.groups.filter((group) =>
        allow.has(group.parent.categoryId),
      ),
    }))
    .filter((section) => section.groups.length > 0);
}
