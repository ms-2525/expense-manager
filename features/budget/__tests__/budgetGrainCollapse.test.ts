import {
  budgetGrainCollapsedPeriodLabel,
  budgetGrainShowsStepper,
  defaultCollapsedBudgetGrains,
  openCollapsedBudgetGrain,
  toggleCollapsedBudgetGrain,
} from '../ui/budgetGrainCollapse';

describe('defaultCollapsedBudgetGrains', () => {
  it('collapses empty grains and leaves lived-in ones open', () => {
    expect(
      defaultCollapsedBudgetGrains([
        { grain: 'day', groups: [] },
        { grain: 'week', groups: [] },
        { grain: 'month', groups: [{ parent: { id: 'g' } }] },
        { grain: 'year', groups: [] },
      ]),
    ).toEqual(new Set(['day', 'week', 'year']));
  });

  it('opens every grain when each has a card', () => {
    expect(
      defaultCollapsedBudgetGrains([
        { grain: 'month', groups: [{ parent: { id: 'a' } }] },
        { grain: 'year', groups: [{ parent: { id: 'b' } }] },
      ]),
    ).toEqual(new Set());
  });
});

describe('toggleCollapsedBudgetGrain', () => {
  it('opens a collapsed grain', () => {
    expect(toggleCollapsedBudgetGrain(new Set(['day', 'week']), 'day')).toEqual(
      new Set(['week']),
    );
  });

  it('collapses an open grain', () => {
    expect(toggleCollapsedBudgetGrain(new Set(['week']), 'month')).toEqual(
      new Set(['week', 'month']),
    );
  });
});

describe('openCollapsedBudgetGrain', () => {
  it('opens a collapsed grain without toggling others', () => {
    expect(openCollapsedBudgetGrain(new Set(['day', 'week']), 'day')).toEqual(
      new Set(['week']),
    );
  });

  it('leaves an already-open grain unchanged', () => {
    expect(openCollapsedBudgetGrain(new Set(['week']), 'month')).toEqual(
      new Set(['week']),
    );
  });
});

describe('budgetGrainShowsStepper', () => {
  it('hides period arrows on a collapsed accordion', () => {
    expect(budgetGrainShowsStepper(true)).toBe(false);
    expect(budgetGrainShowsStepper(false)).toBe(true);
  });
});

describe('budgetGrainCollapsedPeriodLabel', () => {
  it('keeps the period name on the collapsed header', () => {
    expect(budgetGrainCollapsedPeriodLabel(true, 'Aug 26')).toBe('Aug 26');
    expect(budgetGrainCollapsedPeriodLabel(false, 'Aug 26')).toBeNull();
  });
});
