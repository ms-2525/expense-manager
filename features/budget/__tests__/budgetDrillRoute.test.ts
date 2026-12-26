import {
  BUDGET_GRAINS,
  type BudgetGrain,
} from '../domain';
import type { BudgetPaintCard } from '../ui/budgetPaint';
import { findBudgetPaintCard } from '../ui/budgetCardLines';
import {
  budgetDrillHref,
  defaultBudgetOffsets,
  parseBudgetDrillParams,
  type BudgetDrillParams,
} from '../ui/budgetDrillRoute';

function rawOf(href: ReturnType<typeof budgetDrillHref>) {
  return (href as unknown as { params: Record<string, string> }).params;
}

const offsets = {
  ...defaultBudgetOffsets(),
  month: -2,
  quarter: 1,
} as Record<BudgetGrain, number>;

describe('budgetDrillRoute', () => {
  it('round-trips card, subcategory, flow and per-grain offsets', () => {
    const params: BudgetDrillParams = {
      cardId: 'card-1',
      subcategoryId: 'sub-9',
      flow: 'income',
      offsets,
    };
    expect(parseBudgetDrillParams(rawOf(budgetDrillHref(params)))).toEqual(
      params,
    );

    const noSub: BudgetDrillParams = {
      cardId: 'card-1',
      subcategoryId: null,
      flow: 'expense',
      offsets: defaultBudgetOffsets(),
    };
    expect(parseBudgetDrillParams(rawOf(budgetDrillHref(noSub)))).toEqual(
      noSub,
    );
  });

  it('ignores unknown offset grains/values and returns null for malformed params', () => {
    const raw = rawOf(
      budgetDrillHref({
        cardId: 'card-1',
        subcategoryId: null,
        flow: 'investment',
        offsets,
      }),
    );
    const parsed = parseBudgetDrillParams({
      ...raw,
      offsets: `${raw.offsets},fortnight:3,month:NaN`,
    });
    expect(parsed?.offsets.month).toBe(-2);
    expect(Object.keys(parsed?.offsets ?? {}).sort()).toEqual(
      [...BUDGET_GRAINS].sort(),
    );

    expect(parseBudgetDrillParams({})).toBeNull();
    expect(parseBudgetDrillParams({ cardId: 'c', flow: 'nope' })).toBeNull();
    expect(parseBudgetDrillParams({ flow: 'expense' })).toBeNull();
  });

  it('findBudgetPaintCard locates parent and child cards', () => {
    const card = (id: string) => ({ id }) as BudgetPaintCard;
    const sections = [
      {
        groups: [
          { parent: card('p1'), children: [card('c1'), card('c2')] },
          { parent: card('p2'), children: [] },
        ],
      },
    ];
    expect(findBudgetPaintCard(sections, 'p2')?.id).toBe('p2');
    expect(findBudgetPaintCard(sections, 'c1')?.id).toBe('c1');
    expect(findBudgetPaintCard(sections, 'missing')).toBeNull();
  });
});
