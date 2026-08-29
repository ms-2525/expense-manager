import {
  budgetPaceChildGrains,
  budgetPaceRows,
  calendarMonthCount,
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

describe('budgetPaceRows', () => {
  const clip = {
    clipStartIso: '2026-08-01',
    clipEndIso: '2026-08-31',
  };
  const base = {
    active: true as const,
    fillAmountMinor: 3_100_000,
    remainingMinor: 3_100_000,
    countedSpentMinor: 0,
    todayIso: '2026-08-01',
    ...clip,
  };

  it('includes this grain plus strictly smaller (Month → day, week, month)', () => {
    const rows = budgetPaceRows({ grain: 'month', ...base });
    expect(rows.map((r) => r.grain)).toEqual(['day', 'week', 'month']);
    expect(rows[0]!.budgetMinor).toBe(100_000);
    expect(rows[1]!.budgetMinor).toBe(700_000);
    expect(rows[2]!.budgetMinor).toBe(3_100_000);
  });

  it('Week includes Week + Day; this-grain Budget is the fill', () => {
    const rows = budgetPaceRows({
      grain: 'week',
      active: true,
      fillAmountMinor: 700_000,
      remainingMinor: 700_000,
      countedSpentMinor: 0,
      clipStartIso: '2026-08-24',
      clipEndIso: '2026-08-30',
      todayIso: '2026-08-24',
    });
    expect(rows.map((r) => r.grain)).toEqual(['day', 'week']);
    expect(rows[1]!.budgetMinor).toBe(700_000);
    expect(rows[0]!.budgetMinor).toBe(100_000);
  });

  it('Day card has a Day row only', () => {
    const rows = budgetPaceRows({
      grain: 'day',
      active: true,
      fillAmountMinor: 100_000,
      remainingMinor: 60_000,
      countedSpentMinor: 40_000,
      clipStartIso: '2026-08-26',
      clipEndIso: '2026-08-26',
      todayIso: '2026-08-26',
    });
    expect(rows.map((r) => r.grain)).toEqual(['day']);
    expect(rows[0]!.budgetMinor).toBe(100_000);
    expect(rows[0]!.spentMinor).toBe(40_000);
    expect(rows[0]!.safeMinor).toBe(60_000);
  });

  it('elapsed and remaining include today (28 Aug → 28 elapsed, 4 left)', () => {
    const counted = 280_000;
    const rows = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 3_100_000 - counted,
      countedSpentMinor: counted,
      todayIso: '2026-08-28',
      ...clip,
    });
    expect(rows[0]!.spentMinor).toBe(10_000);
    expect(rows[1]!.spentMinor).toBe(70_000);
    expect(rows[2]!.spentMinor).toBe(280_000);
    expect(rows[0]!.safeMinor).toBe(705_000);
    expect(rows[1]!.safeMinor).toBe(2_820_000);
    expect(rows[2]!.safeMinor).toBe(2_820_000);
  });

  it('Spent is the average of counted over elapsed, not a nested-window raw', () => {
    const rows = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 1_000_000,
      countedSpentMinor: 2_100_000,
      todayIso: '2026-08-22',
      ...clip,
    });
    expect(rows[0]!.spentMinor).toBe(Math.floor(2_100_000 / 22));
    expect(rows[1]!.spentMinor).toBe(Math.floor((2_100_000 * 7) / 22));
    expect(rows[2]!.spentMinor).toBe(2_100_000);
    expect(rows[0]!.safeMinor).toBe(100_000);
    expect(rows[1]!.safeMinor).toBe(700_000);
  });

  it('zeros Safe when the box is over or already ended', () => {
    const over = budgetPaceRows({
      grain: 'week',
      active: true,
      fillAmountMinor: 700_000,
      remainingMinor: -50_000,
      countedSpentMinor: 750_000,
      clipStartIso: '2026-08-24',
      clipEndIso: '2026-08-30',
      todayIso: '2026-08-26',
    });
    expect(over.map((r) => r.grain)).toEqual(['day', 'week']);
    expect(over.every((r) => r.safeMinor === 0)).toBe(true);

    const past = budgetPaceRows({
      grain: 'month',
      active: true,
      fillAmountMinor: 3_100_000,
      remainingMinor: 500_000,
      countedSpentMinor: 2_600_000,
      todayIso: '2026-09-01',
      ...clip,
    });
    expect(past.every((r) => r.safeMinor === 0)).toBe(true);
    expect(past[0]!.budgetMinor).toBe(100_000);
  });

  it('hides on inactive cards', () => {
    expect(
      budgetPaceRows({
        grain: 'month',
        active: false,
        fillAmountMinor: 3_100_000,
        remainingMinor: 3_100_000,
        countedSpentMinor: 0,
        clipStartIso: null,
        clipEndIso: null,
        todayIso: '2026-08-26',
      }),
    ).toEqual([]);
  });

  it('captions the day/week/month counts used for each average', () => {
    const start = budgetPaceRows({ grain: 'month', ...base });
    expect(start[0]!.budgetDivisor).toBe('(31 days)');
    expect(start[1]!.budgetDivisor).toBe('(4 weeks)');
    expect(start[2]!.budgetDivisor).toBe('(1 month)');
    expect(start[0]!.spentDivisor).toBe('(1 day)');
    expect(start[0]!.safeDivisor).toBe('(31 days)');

    const late = budgetPaceRows({
      grain: 'month',
      ...base,
      countedSpentMinor: 280_000,
      remainingMinor: 2_820_000,
      todayIso: '2026-08-28',
    });
    expect(late[0]!.spentDivisor).toBe('(28 days)');
    expect(late[0]!.safeDivisor).toBe('(4 days)');
    expect(late[1]!.spentDivisor).toBe('(4 weeks)');
    expect(late[1]!.safeDivisor).toBe('(4 days)');
    expect(late[2]!.spentDivisor).toBe('(1 month)');
    expect(late[2]!.safeDivisor).toBe('(1 month)');
  });

  it('year cards add this-grain Year; Month share is calendar months in the clip', () => {
    const rows = budgetPaceRows({
      grain: 'year',
      active: true,
      fillAmountMinor: 12_000_000,
      remainingMinor: 12_000_000,
      countedSpentMinor: 0,
      clipStartIso: '2026-04-01',
      clipEndIso: '2027-03-31',
      todayIso: '2026-04-01',
    });
    expect(rows.map((r) => r.grain)).toEqual(['day', 'week', 'month', 'year']);
    expect(rows[2]!.budgetMinor).toBe(1_000_000);
    expect(rows[3]!.budgetMinor).toBe(12_000_000);
    expect(rows[2]!.budgetDivisor).toBe('(12 months)');
    expect(rows[3]!.budgetDivisor).toBe('(1 year)');
  });
});
