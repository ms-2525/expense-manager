/**
 * Invert time-box sections into one board per category.
 * Chip order is large→small (Year … Day). Time view stays Day→Year.
 * Category order follows the master list (Settings sort).
 */

import { type BudgetGrain } from '../domain';
import type { BudgetPaintGroup } from './budgetPaint';

/** Category-board grain chips — Year first, Day last. */
export const BUDGET_CATEGORY_GRAINS: readonly BudgetGrain[] = [
  'year',
  'half-year',
  'quarter',
  'month',
  'week',
  'day',
];

function categoryGrainRank(grain: BudgetGrain): number {
  const rank = BUDGET_CATEGORY_GRAINS.indexOf(grain);
  return rank < 0 ? BUDGET_CATEGORY_GRAINS.length : rank;
}

function sortCategoryGrains(
  slots: readonly BudgetCategoryGrainSlot[],
): BudgetCategoryGrainSlot[] {
  return slots.slice().sort(
    (a, b) => categoryGrainRank(a.grain) - categoryGrainRank(b.grain),
  );
}

export type BudgetCategoryGrainSlot = {
  grain: BudgetGrain;
  group: BudgetPaintGroup;
  label: string;
  range: string;
  canStepOlder: boolean;
  canStepNewer: boolean;
};

export type BudgetCategoryBoard = {
  categoryId: string;
  name: string;
  icon: string | null;
  grains: readonly BudgetCategoryGrainSlot[];
};

export function budgetCategoryBoards(
  sections: readonly {
    grain: BudgetGrain;
    label: string;
    range: string;
    canStepOlder: boolean;
    canStepNewer: boolean;
    groups: readonly BudgetPaintGroup[];
  }[],
  categoryOrder: readonly {
    id: string;
    name: string;
    icon: string | null;
  }[],
): BudgetCategoryBoard[] {
  const slotsByCat = new Map<string, BudgetCategoryGrainSlot[]>();
  const meta = new Map<string, { name: string; icon: string | null }>();

  for (const section of sections) {
    for (const group of section.groups) {
      const id = group.parent.categoryId;
      const list = slotsByCat.get(id) ?? [];
      list.push({
        grain: section.grain,
        group,
        label: section.label,
        range: section.range,
        canStepOlder: section.canStepOlder,
        canStepNewer: section.canStepNewer,
      });
      slotsByCat.set(id, list);
      if (!meta.has(id)) {
        meta.set(id, {
          name: group.parent.name,
          icon: group.parent.icon,
        });
      }
    }
  }

  const boards: BudgetCategoryBoard[] = [];
  const seen = new Set<string>();
  for (const cat of categoryOrder) {
    const grains = slotsByCat.get(cat.id);
    if (!grains?.length) continue;
    boards.push({
      categoryId: cat.id,
      name: cat.name,
      icon: cat.icon,
      grains: sortCategoryGrains(grains),
    });
    seen.add(cat.id);
  }
  for (const [id, grains] of slotsByCat) {
    if (seen.has(id)) continue;
    const fallback = meta.get(id);
    boards.push({
      categoryId: id,
      name: fallback?.name ?? 'Category',
      icon: fallback?.icon ?? null,
      grains: sortCategoryGrains(grains),
    });
  }
  return boards;
}

export function budgetSelectedGrainSlot(
  board: BudgetCategoryBoard,
  selected: BudgetGrain | undefined,
): BudgetCategoryGrainSlot {
  if (selected) {
    const hit = board.grains.find((slot) => slot.grain === selected);
    if (hit) return hit;
  }
  return board.grains[0]!;
}
