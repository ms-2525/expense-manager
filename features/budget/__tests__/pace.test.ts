import {
  addNestedSpentIfInRange,
  budgetPaceChildGrains,
  budgetPaceRows,
  calendarMonthCount,
  emptyNestedSpentMinor,
  nestedPaceRange,
} from '../domain/pace';

describe('budgetPaceChildGrains', () => {
  it('shows only strictly smaller boxes', () => {
    expect(budgetPaceChildGrains('day')).toEqual([]);
    expect(budgetPaceChildGrains('week')).toEqual(['day']);
    expect(budgetPaceChildGrains('month')).toEqual(['day', 'week']);
    expect(budgetPaceChildGrains('quarter')).toEqual(['day', 'week', 'month']);
    expect(budgetPaceChildGrains('half-year')).toEqual(['day', 'week', 'month']);
    expect(budgetPaceChildGrains('year')).toEqual(['day', 'week', 'month']);
  });
});

describe('calendarMonthCount', () => {
  it('counts inclusive calendar months', () => {
    expect(calendarMonthCount('2026-04-01', '2027-03-31')).toBe(12);
    expect(calendarMonthCount('2026-08-01', '2026-08-31')).toBe(1);
    expect(calendarMonthCount('2026-08-26', '2026-10-01')).toBe(3);
  });
});

describe('nestedPaceRange', () => {
  it('clips today to the card window', () => {
    expect(
      nestedPaceRange('day', '2026-08-26', '2026-08-01', '2026-08-31'),
    ).toEqual({ startIso: '2026-08-26', endIso: '2026-08-26' });
    expect(
      nestedPaceRange('day', '2026-09-01', '2026-08-01', '2026-08-31'),
    ).toBeNull();
  });

  it('uses Monday–Sunday weeks', () => {
    expect(
      nestedPaceRange('week', '2026-08-26', '2026-08-01', '2026-08-31'),
    ).toEqual({ startIso: '2026-08-24', endIso: '2026-08-30' });
  });
});

describe('budgetPaceRows', () => {
  const clip = {
    clipStartIso: '2026-08-01',
    clipEndIso: '2026-08-31',
  };

  it('splits a 31-day month fill into day and week budget limits', () => {
    const rows = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 3_100_000,
      todayIso: '2026-08-01',
      nestedSpentMinor: emptyNestedSpentMinor(),
      ...clip,
    });
    expect(rows.map((r) => r.grain)).toEqual(['day', 'week']);
    expect(rows[0]!.budgetMinor).toBe(100_000);
    expect(rows[1]!.budgetMinor).toBe(700_000);
  });

  it('uses remaining days for Safe, not the whole box', () => {
    const rows = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 1_000_000,
      todayIso: '2026-08-22',
      nestedSpentMinor: { day: 20_000, week: 80_000, month: 0 },
      ...clip,
    });
    expect(rows[0]!.safeMinor).toBe(100_000);
    expect(rows[1]!.safeMinor).toBe(700_000);
    expect(rows[0]!.spentMinor).toBe(20_000);
    expect(rows[1]!.spentMinor).toBe(80_000);
  });

  it('zeros Safe when the box is over or already ended', () => {
    const over = budgetPaceRows({
      grain: 'week',
      active: true,
      fillAmountMinor: 700_000,
      remainingMinor: -50_000,
      clipStartIso: '2026-08-24',
      clipEndIso: '2026-08-30',
      todayIso: '2026-08-26',
      nestedSpentMinor: emptyNestedSpentMinor(),
    });
    expect(over).toHaveLength(1);
    expect(over[0]!.safeMinor).toBe(0);

    const past = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 500_000,
      todayIso: '2026-09-01',
      nestedSpentMinor: emptyNestedSpentMinor(),
      ...clip,
    });
    expect(past[0]!.safeMinor).toBe(0);
    expect(past[0]!.budgetMinor).toBe(100_000);
  });

  it('hides on day grain and inactive cards', () => {
    expect(
      budgetPaceRows({
        grain: 'day',
        active: true,
        fillAmountMinor: 100_000,
        remainingMinor: 100_000,
        clipStartIso: '2026-08-26',
        clipEndIso: '2026-08-26',
        todayIso: '2026-08-26',
        nestedSpentMinor: emptyNestedSpentMinor(),
      }),
    ).toEqual([]);
    expect(
      budgetPaceRows({
        grain: 'month',
        active: false,
        fillAmountMinor: 3_100_000,
        remainingMinor: 3_100_000,
        clipStartIso: null,
        clipEndIso: null,
        todayIso: '2026-08-26',
        nestedSpentMinor: emptyNestedSpentMinor(),
      }),
    ).toEqual([]);
  });

  it('year cards add a month row from calendar months in the clip', () => {
    const rows = budgetPaceRows({
      grain: 'year',
      active: true,
      fillAmountMinor: 12_000_000,
      remainingMinor: 12_000_000,
      clipStartIso: '2026-04-01',
      clipEndIso: '2027-03-31',
      todayIso: '2026-04-01',
      nestedSpentMinor: emptyNestedSpentMinor(),
    });
    expect(rows.map((r) => r.grain)).toEqual(['day', 'week', 'month']);
    expect(rows[2]!.budgetMinor).toBe(1_000_000);
  });
});

describe('addNestedSpentIfInRange', () => {
  it('counts a posting into every nested window that contains it', () => {
    const nested = emptyNestedSpentMinor();
    addNestedSpentIfInRange(
      nested,
      '2026-08-26',
      50_000,
      '2026-08-26',
      '2026-08-01',
      '2026-08-31',
    );
    expect(nested.day).toBe(50_000);
    expect(nested.week).toBe(50_000);
    expect(nested.month).toBe(50_000);
  });
});
