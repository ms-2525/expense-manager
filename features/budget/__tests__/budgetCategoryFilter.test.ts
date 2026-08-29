import { budgetCategoryBoards } from '../ui/budgetCategoryBoards';
import {
  BUDGET_CATEGORY_FILTER_CHIP,
  buildBudgetCategoryFilterOptions,
  buildBudgetCategoryFilterTrigger,
  filterBudgetBoardsByCategory,
  filterBudgetSectionsByCategory,
  resolveBudgetCategoryFilter,
  toggleBudgetCategoryFilter,
} from '../ui/budgetCategoryFilter';
import type { BudgetPaintCard, BudgetPaintGroup } from '../ui/budgetPaint';

function parent(
  partial: Pick<BudgetPaintCard, 'id' | 'categoryId' | 'name' | 'grain'> &
    Partial<BudgetPaintCard>,
): BudgetPaintCard {
  return {
    flow: 'expense',
    parentBudgetId: null,
    active: true,
    isLeftover: false,
    spentMinor: 0,
    rawNetMinor: 0,
    fillAmountMinor: 100,
    totalAmountMinor: 100,
    remainingMinor: 100,
    percent: 0,
    tone: 'under',
    startIso: '2026-08-01',
    endIso: null,
    clipStartIso: '2026-08-01',
    clipEndIso: '2026-08-31',
    pace: [],
    icon: '🛒',
    ...partial,
  };
}

function group(card: BudgetPaintCard): BudgetPaintGroup {
  return { parent: card, children: [] };
}

const groceriesWeek = group(
  parent({
    id: 'g-w',
    categoryId: 'groceries',
    name: 'Groceries',
    grain: 'week',
  }),
);
const groceriesMonth = group(
  parent({
    id: 'g-m',
    categoryId: 'groceries',
    name: 'Groceries',
    grain: 'month',
    percent: 80,
    tone: 'close',
  }),
);
const fuelWeek = group(
  parent({
    id: 'f-w',
    categoryId: 'fuel',
    name: 'Fuel',
    grain: 'week',
    icon: '⛽',
    percent: 120,
    tone: 'exceeded',
  }),
);

const sections = [
  {
    grain: 'week' as const,
    label: 'This week',
    range: '25–31 Aug',
    canStepOlder: true,
    canStepNewer: false,
    groups: [groceriesWeek, fuelWeek],
  },
  {
    grain: 'month' as const,
    label: 'Aug 2026',
    range: '01–31 Aug',
    canStepOlder: true,
    canStepNewer: false,
    groups: [groceriesMonth],
  },
];

const boards = budgetCategoryBoards(sections, [
  { id: 'fuel', name: 'Fuel', icon: '⛽' },
  { id: 'groceries', name: 'Groceries', icon: '🛒' },
]);

describe('buildBudgetCategoryFilterOptions', () => {
  it('lists available categories with the worst time-bucket tone', () => {
    expect(buildBudgetCategoryFilterOptions(boards)).toEqual([
      {
        key: 'fuel',
        label: 'Fuel',
        tone: 'hotRed',
        emoji: '⛽',
        accessibilityLabel: 'Fuel, hotRed',
      },
      {
        key: 'groceries',
        label: 'Groceries',
        tone: 'amber',
        emoji: '🛒',
        accessibilityLabel: 'Groceries, amber',
      },
    ]);
  });
});

describe('buildBudgetCategoryFilterTrigger', () => {
  it('is Categories when nothing is picked', () => {
    expect(buildBudgetCategoryFilterTrigger(boards, [])).toEqual({
      key: BUDGET_CATEGORY_FILTER_CHIP,
      label: 'Categories',
      tone: 'blue',
      selected: false,
      accessibilityLabel: 'Categories. Tap to filter',
    });
  });

  it('shows the icon and name for one pick; count only once for several', () => {
    const one = buildBudgetCategoryFilterTrigger(boards, ['fuel']);
    expect(one.label).toBe('Fuel');
    expect(one.emoji).toBe('⛽');
    expect(one.count).toBeUndefined();
    const many = buildBudgetCategoryFilterTrigger(boards, [
      'fuel',
      'groceries',
    ]);
    expect(many.label).toBe('Categories');
    expect(many.emoji).toBeUndefined();
    expect(many.count).toBe(2);
    expect(many.selected).toBe(true);
  });
});

describe('resolveBudgetCategoryFilter', () => {
  it('drops ids that are not on this tab', () => {
    expect(resolveBudgetCategoryFilter(['fuel', 'rent'], boards)).toEqual([
      'fuel',
    ]);
    expect(resolveBudgetCategoryFilter(['rent'], boards)).toEqual([]);
  });
});

describe('toggleBudgetCategoryFilter', () => {
  it('adds and removes without forcing a leftover All chip', () => {
    expect(toggleBudgetCategoryFilter([], 'fuel')).toEqual(['fuel']);
    expect(toggleBudgetCategoryFilter(['fuel'], 'groceries')).toEqual([
      'fuel',
      'groceries',
    ]);
    expect(toggleBudgetCategoryFilter(['fuel', 'groceries'], 'fuel')).toEqual([
      'groceries',
    ]);
  });
});

describe('filterBudgetBoardsByCategory', () => {
  it('empty selection keeps every board; several ids keep those boards', () => {
    expect(filterBudgetBoardsByCategory(boards, [])).toEqual(boards);
    expect(
      filterBudgetBoardsByCategory(boards, ['groceries']).map(
        (b) => b.categoryId,
      ),
    ).toEqual(['groceries']);
    expect(
      filterBudgetBoardsByCategory(boards, ['fuel', 'groceries']).map(
        (b) => b.categoryId,
      ),
    ).toEqual(['fuel', 'groceries']);
  });
});

describe('filterBudgetSectionsByCategory', () => {
  it('keeps empty grain wells when nothing is picked', () => {
    const emptyQuarter = {
      grain: 'quarter' as const,
      label: 'Q3 2026',
      range: '01 Jul–30 Sep',
      canStepOlder: false,
      canStepNewer: false,
      groups: [],
    };
    const withEmpty = [...sections, emptyQuarter];
    expect(filterBudgetSectionsByCategory(withEmpty, [])).toEqual(withEmpty);
  });

  it('hides time buckets that have none of the picked categories', () => {
    const fuelOnly = filterBudgetSectionsByCategory(sections, ['fuel']);
    expect(fuelOnly.map((s) => s.grain)).toEqual(['week']);
    expect(fuelOnly[0]!.groups.map((g) => g.parent.id)).toEqual(['f-w']);

    const groceries = filterBudgetSectionsByCategory(sections, ['groceries']);
    expect(groceries.map((s) => s.grain)).toEqual(['week', 'month']);
    expect(groceries[0]!.groups.map((g) => g.parent.id)).toEqual(['g-w']);
  });
});
