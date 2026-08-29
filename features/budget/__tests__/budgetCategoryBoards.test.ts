import type { BudgetPaintCard, BudgetPaintGroup } from '../ui/budgetPaint';
import {
  BUDGET_CATEGORY_GRAINS,
  budgetCategoryBoards,
  budgetSelectedGrainSlot,
} from '../ui/budgetCategoryBoards';
import {
  DEFAULT_BUDGET_PAGE_VIEW,
  budgetPageViewToggle,
} from '../ui/budgetPageView';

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

describe('budgetCategoryBoards', () => {
  it('groups time boxes under the category master order', () => {
    const boards = budgetCategoryBoards(sections, [
      { id: 'fuel', name: 'Fuel', icon: '⛽' },
      { id: 'groceries', name: 'Groceries', icon: '🛒' },
    ]);
    expect(boards.map((b) => b.categoryId)).toEqual(['fuel', 'groceries']);
    expect(boards[1]!.grains.map((g) => g.grain)).toEqual(['month', 'week']);
    expect(BUDGET_CATEGORY_GRAINS).toEqual([
      'year',
      'half-year',
      'quarter',
      'month',
      'week',
      'day',
    ]);
    expect(boards[0]!.grains).toHaveLength(1);
    expect(boards[0]!.grains[0]!.group.parent.id).toBe('f-w');
  });

  it('skips categories with no cards on this tab', () => {
    const boards = budgetCategoryBoards(sections, [
      { id: 'rent', name: 'Rent', icon: '🏠' },
      { id: 'groceries', name: 'Groceries', icon: '🛒' },
    ]);
    expect(boards.map((b) => b.categoryId)).toEqual(['groceries', 'fuel']);
  });

  it('keeps a category that is missing from the master list', () => {
    const boards = budgetCategoryBoards(sections, []);
    expect(boards.map((b) => b.categoryId).sort()).toEqual(['fuel', 'groceries']);
  });
});

describe('budgetSelectedGrainSlot', () => {
  const board = budgetCategoryBoards(sections, [
    { id: 'groceries', name: 'Groceries', icon: '🛒' },
  ])[0]!;

  it('defaults to the first grain on the board', () => {
    expect(budgetSelectedGrainSlot(board, undefined).grain).toBe('month');
  });

  it('keeps a grain that exists on the board', () => {
    expect(budgetSelectedGrainSlot(board, 'month').group.parent.id).toBe('g-m');
  });

  it('falls back when the saved grain is not on this tab', () => {
    expect(budgetSelectedGrainSlot(board, 'year').grain).toBe('month');
  });
});

describe('budgetPageViewToggle', () => {
  it('opens on category view', () => {
    expect(DEFAULT_BUDGET_PAGE_VIEW).toBe('category');
  });

  it('shows grid to open category view, calendar to return to time', () => {
    expect(budgetPageViewToggle('time')).toEqual({
      icon: 'grid-outline',
      accessibilityLabel: 'Show category view',
    });
    expect(budgetPageViewToggle('category')).toEqual({
      icon: 'calendar-outline',
      accessibilityLabel: 'Show time view',
    });
  });
});
