import {
  budgetGrainCanStep,
  budgetStepperBounds,
  clampBudgetGrainOffset,
} from '../domain/step';

const AUG_20_2026 = new Date(2026, 7, 20, 12, 0, 0, 0);
const TODAY = '2026-08-20';

describe('budgetStepperBounds', () => {
  it('uses today only when there are no cards', () => {
    expect(budgetStepperBounds([], TODAY)).toEqual({
      minIso: TODAY,
      maxIso: TODAY,
    });
  });

  it('caps an open-ended card at today', () => {
    expect(
      budgetStepperBounds([{ startIso: '2026-08-20', endIso: null }], TODAY),
    ).toEqual({ minIso: '2026-08-20', maxIso: TODAY });
  });

  it('keeps a closed span that ended in the past', () => {
    expect(
      budgetStepperBounds(
        [{ startIso: '2026-01-01', endIso: '2026-03-31' }],
        TODAY,
      ),
    ).toEqual({ minIso: '2026-01-01', maxIso: '2026-03-31' });
  });

  it('does not walk into a future-only start', () => {
    expect(
      budgetStepperBounds(
        [{ startIso: '2026-10-01', endIso: '2026-12-31' }],
        TODAY,
      ),
    ).toEqual({ minIso: TODAY, maxIso: TODAY });
  });
});

describe('budgetGrainCanStep', () => {
  const openFromToday = budgetStepperBounds(
    [{ startIso: '2026-08-20', endIso: null }],
    TODAY,
  );

  it('hides both arrows on the current month of an Aug–open card', () => {
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: 1,
        bounds: openFromToday,
        now: AUG_20_2026,
      }),
    ).toBe(false);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: -1,
        bounds: openFromToday,
        now: AUG_20_2026,
      }),
    ).toBe(false);
  });

  it('shows older when the previous month still overlaps the cards', () => {
    const fromJuly = budgetStepperBounds(
      [{ startIso: '2026-07-01', endIso: null }],
      TODAY,
    );
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: 1,
        bounds: fromJuly,
        now: AUG_20_2026,
      }),
    ).toBe(true);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 1,
        direction: 1,
        bounds: fromJuly,
        now: AUG_20_2026,
      }),
    ).toBe(false);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 1,
        direction: -1,
        bounds: fromJuly,
        now: AUG_20_2026,
      }),
    ).toBe(true);
  });

  it('hides both arrows when the grain has no cards', () => {
    const empty = budgetStepperBounds([], TODAY);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: 1,
        bounds: empty,
        now: AUG_20_2026,
      }),
    ).toBe(false);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: -1,
        bounds: empty,
        now: AUG_20_2026,
      }),
    ).toBe(false);
  });

  it('never steps into the future', () => {
    const wide = budgetStepperBounds(
      [{ startIso: '2025-01-01', endIso: null }],
      TODAY,
    );
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        direction: -1,
        bounds: wide,
        now: AUG_20_2026,
      }),
    ).toBe(false);
  });
});

describe('clampBudgetGrainOffset', () => {
  it('snaps current month back onto a span that already ended', () => {
    const endedMarch = budgetStepperBounds(
      [{ startIso: '2026-01-01', endIso: '2026-03-31' }],
      TODAY,
    );
    expect(
      clampBudgetGrainOffset({
        grain: 'month',
        fyStartMonth: 4,
        offset: 0,
        bounds: endedMarch,
        now: AUG_20_2026,
      }),
    ).toBe(5);

    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 5,
        direction: -1,
        bounds: endedMarch,
        now: AUG_20_2026,
      }),
    ).toBe(false);
    expect(
      budgetGrainCanStep({
        grain: 'month',
        fyStartMonth: 4,
        offset: 5,
        direction: 1,
        bounds: endedMarch,
        now: AUG_20_2026,
      }),
    ).toBe(true);
  });
});
