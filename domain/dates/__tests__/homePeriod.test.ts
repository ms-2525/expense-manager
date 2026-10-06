import {
  assertCustomRange,
  clampHomePeriodStateToBounds,
  customRangeDayCount,
  defaultHomePeriodState,
  formatFinancialYearLabel,
  formatHomePeriodLabel,
  fyStartYearFromParts,
  fyStartYearFromYearMonth,
  homePeriodCanStep,
  homePeriodCanStepInDirection,
  homePeriodModeTitle,
  homePeriodStateForMode,
  homePeriodWindowOverlapsBounds,
  isoDateInHomeWindow,
  isoDateInInclusiveRange,
  listFyStartYearsFromYearMonths,
  MAX_CUSTOM_SPAN_DAYS,
  resolveHomePeriodDataBounds,
  resolveHomePeriodWindow,
  snapHomePeriodToLatestData,
  stepHomePeriod,
  stepHomePeriodWithinBounds,
  type HomePeriodState,
} from '../homePeriod';

describe('financial year from year-month', () => {
  it('maps months into April FY start years', () => {
    expect(fyStartYearFromYearMonth('2026-03', 4)).toBe(2025);
    expect(fyStartYearFromYearMonth('2026-04', 4)).toBe(2026);
    expect(fyStartYearFromYearMonth('2026-12', 4)).toBe(2026);
    expect(fyStartYearFromParts(2026, 3, 4)).toBe(2025);
    expect(fyStartYearFromParts(2026, 4, 4)).toBe(2026);
  });

  it('respects custom FY start month', () => {
    expect(fyStartYearFromYearMonth('2026-06', 7)).toBe(2025);
    expect(fyStartYearFromYearMonth('2026-07', 7)).toBe(2026);
  });

  it('formats FY label', () => {
    expect(formatFinancialYearLabel(2025, 4)).toBe('Apr 2025 to Mar 2026');
    expect(formatFinancialYearLabel(2025, 7)).toBe('Jul 2025 to Jun 2026');
  });

  it('lists distinct FYs newest first', () => {
    expect(
      listFyStartYearsFromYearMonths(
        ['2026-05', '2026-03', '2025-06', '2024-04'],
        4,
      ),
    ).toEqual([2026, 2025, 2024]);
  });
});

describe('resolveHomePeriodWindow', () => {
  it('all_time is unbounded', () => {
    expect(resolveHomePeriodWindow({ mode: 'all_time' })).toEqual({
      bounded: false,
    });
  });

  it('custom uses inclusive bounds', () => {
    const w = resolveHomePeriodWindow({
      mode: 'custom',
      startIso: '2026-01-01',
      endIso: '2026-01-10',
    });
    expect(w).toEqual({
      bounded: true,
      startIso: '2026-01-01',
      endIso: '2026-01-10',
    });
  });

  it('day/week/month/year use anchor not “now”', () => {
    const day = resolveHomePeriodWindow({
      mode: 'day',
      anchorIso: '2026-03-05',
    });
    expect(day).toEqual({
      bounded: true,
      startIso: '2026-03-05',
      endIso: '2026-03-05',
    });

    const week = resolveHomePeriodWindow({
      mode: 'week',
      anchorIso: '2026-03-05', // Thursday
    });
    expect(week).toEqual({
      bounded: true,
      startIso: '2026-03-02',
      endIso: '2026-03-08',
    });

    const month = resolveHomePeriodWindow({
      mode: 'month',
      anchorIso: '2026-02-20',
    });
    expect(month).toEqual({
      bounded: true,
      startIso: '2026-02-01',
      endIso: '2026-02-28',
    });

    const leapFeb = resolveHomePeriodWindow({
      mode: 'month',
      anchorIso: '2024-02-20',
    });
    expect(leapFeb).toEqual({
      bounded: true,
      startIso: '2024-02-01',
      endIso: '2024-02-29',
    });
  });

  it('year uses April FY by default', () => {
    expect(
      resolveHomePeriodWindow({ mode: 'year', anchorIso: '2026-07-15' }),
    ).toEqual({
      bounded: true,
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    expect(
      resolveHomePeriodWindow({ mode: 'year', anchorIso: '2026-02-10' }),
    ).toEqual({
      bounded: true,
      startIso: '2025-04-01',
      endIso: '2026-03-31',
    });
  });

  it('year respects custom FY start month', () => {
    expect(
      resolveHomePeriodWindow(
        { mode: 'year', anchorIso: '2026-03-15' },
        7,
      ),
    ).toEqual({
      bounded: true,
      startIso: '2025-07-01',
      endIso: '2026-06-30',
    });
  });
});

describe('assertCustomRange / span', () => {
  it('accepts 1-day range', () => {
    expect(assertCustomRange('2026-08-01', '2026-08-01')).toEqual({
      startIso: '2026-08-01',
      endIso: '2026-08-01',
    });
    expect(customRangeDayCount('2026-08-01', '2026-08-01')).toBe(1);
  });

  it('normalizes swapped ends', () => {
    expect(assertCustomRange('2026-08-10', '2026-08-01')).toEqual({
      startIso: '2026-08-01',
      endIso: '2026-08-10',
    });
  });

  it('accepts max 360-day span', () => {
    // 360 inclusive days from 2026-01-01 = 2026-12-26
    expect(customRangeDayCount('2026-01-01', '2026-12-26')).toBe(360);
    expect(assertCustomRange('2026-01-01', '2026-12-26').endIso).toBe(
      '2026-12-26',
    );
  });

  it('rejects longer than 360 days', () => {
    expect(() => assertCustomRange('2026-01-01', '2026-12-27')).toThrow(
      /360/,
    );
  });

  it('MAX_CUSTOM_SPAN_DAYS is 360', () => {
    expect(MAX_CUSTOM_SPAN_DAYS).toBe(360);
  });
});

describe('stepHomePeriod', () => {
  it('steps day by ±1', () => {
    const state: HomePeriodState = { mode: 'day', anchorIso: '2026-08-01' };
    expect(stepHomePeriod(state, 1)).toEqual({
      mode: 'day',
      anchorIso: '2026-08-02',
    });
    expect(stepHomePeriod(state, -1)).toEqual({
      mode: 'day',
      anchorIso: '2026-07-31',
    });
  });

  it('steps week by ±7 days', () => {
    const state: HomePeriodState = { mode: 'week', anchorIso: '2026-08-01' };
    const next = stepHomePeriod(state, 1);
    expect(next).toEqual({ mode: 'week', anchorIso: '2026-08-08' });
    const w = resolveHomePeriodWindow(next);
    expect(w).toEqual({
      bounded: true,
      startIso: '2026-08-03',
      endIso: '2026-08-09',
    });
  });

  it('steps month by calendar month', () => {
    const state: HomePeriodState = { mode: 'month', anchorIso: '2026-01-15' };
    expect(stepHomePeriod(state, 1)).toEqual({
      mode: 'month',
      anchorIso: '2026-02-15',
    });
    expect(stepHomePeriod(state, -1)).toEqual({
      mode: 'month',
      anchorIso: '2025-12-15',
    });
  });

  it('clamps 31 Jan into February instead of inventing 31 Feb', () => {
    const from31: HomePeriodState = { mode: 'month', anchorIso: '2026-01-31' };
    expect(stepHomePeriod(from31, 1)).toEqual({
      mode: 'month',
      anchorIso: '2026-02-28',
    });
    expect(stepHomePeriod({ mode: 'month', anchorIso: '2024-01-31' }, 1)).toEqual(
      {
        mode: 'month',
        anchorIso: '2024-02-29',
      },
    );
  });

  it('steps year (FY) by 12 months', () => {
    const state: HomePeriodState = { mode: 'year', anchorIso: '2026-06-15' };
    const next = stepHomePeriod(state, 1);
    expect(next).toEqual({ mode: 'year', anchorIso: '2027-06-15' });
    expect(resolveHomePeriodWindow(next, 4)).toEqual({
      bounded: true,
      startIso: '2027-04-01',
      endIso: '2028-03-31',
    });
  });

  it('steps custom by full span length', () => {
    // 10 inclusive days → shift by 10
    const state: HomePeriodState = {
      mode: 'custom',
      startIso: '2026-01-01',
      endIso: '2026-01-10',
    };
    expect(stepHomePeriod(state, 1)).toEqual({
      mode: 'custom',
      startIso: '2026-01-11',
      endIso: '2026-01-20',
    });
    expect(stepHomePeriod(state, -1)).toEqual({
      mode: 'custom',
      startIso: '2025-12-22',
      endIso: '2025-12-31',
    });
  });

  it('all_time does not step', () => {
    const state: HomePeriodState = { mode: 'all_time' };
    expect(stepHomePeriod(state, 1)).toEqual(state);
    expect(homePeriodCanStep(state)).toBe(false);
  });
});

describe('isoDateInHomeWindow', () => {
  it('includes edges when bounded', () => {
    const w = {
      bounded: true as const,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    };
    expect(isoDateInHomeWindow('2026-07-01', w)).toBe(true);
    expect(isoDateInHomeWindow('2026-07-31', w)).toBe(true);
    expect(isoDateInHomeWindow('2026-06-30', w)).toBe(false);
  });

  it('all_time accepts every date', () => {
    const w = { bounded: false as const };
    expect(isoDateInHomeWindow('1900-01-01', w)).toBe(true);
    expect(isoDateInHomeWindow('2099-12-31', w)).toBe(true);
  });
});

describe('isoDateInInclusiveRange', () => {
  it('includes start and end; excludes the day before start and the day after end', () => {
    expect(
      isoDateInInclusiveRange('2026-07-01', '2026-07-01', '2026-07-31'),
    ).toBe(true);
    expect(
      isoDateInInclusiveRange('2026-07-31', '2026-07-01', '2026-07-31'),
    ).toBe(true);
    expect(
      isoDateInInclusiveRange('2026-06-30', '2026-07-01', '2026-07-31'),
    ).toBe(false);
    expect(
      isoDateInInclusiveRange('2026-08-01', '2026-07-01', '2026-07-31'),
    ).toBe(false);
  });
});

describe('defaults and mode pick', () => {
  it('default first launch is current month', () => {
    const s = defaultHomePeriodState(new Date(2026, 7, 1));
    expect(s).toEqual({ mode: 'month', anchorIso: '2026-08-01' });
  });

  it('picking day uses today', () => {
    const s = homePeriodStateForMode('day', {
      today: new Date(2026, 7, 1),
    });
    expect(s).toEqual({ mode: 'day', anchorIso: '2026-08-01' });
  });

  it('picking week after custom uses today Mon–Sun week, not custom bounds', () => {
    const today = new Date(2026, 7, 1); // Sat 1 Aug 2026
    const s = homePeriodStateForMode('week', {
      today,
      previous: {
        mode: 'custom',
        startIso: '2026-01-01',
        endIso: '2026-01-07',
      },
    });
    expect(s).toEqual({ mode: 'week', anchorIso: '2026-08-01' });
    const w = resolveHomePeriodWindow(s);
    // Mon 27 Jul – Sun 2 Aug (weekStartsOn Monday)
    expect(w).toEqual({
      bounded: true,
      startIso: '2026-07-27',
      endIso: '2026-08-02',
    });
  });

  it('picking month / year re-anchor on today (ignore previous anchor)', () => {
    const today = new Date(2026, 7, 1);
    const previous: HomePeriodState = {
      mode: 'month',
      anchorIso: '2025-01-15',
    };
    expect(
      homePeriodStateForMode('month', { today, previous }),
    ).toEqual({ mode: 'month', anchorIso: '2026-08-01' });
    expect(
      homePeriodStateForMode('year', { today, previous }),
    ).toEqual({ mode: 'year', anchorIso: '2026-08-01' });
  });

  it('picking all_time', () => {
    expect(homePeriodStateForMode('all_time')).toEqual({ mode: 'all_time' });
  });
});

describe('labels and titles', () => {
  it('mode titles match product copy', () => {
    expect(homePeriodModeTitle('year')).toBe('Current financial year');
    expect(homePeriodModeTitle('all_time')).toBe('All time');
    expect(homePeriodModeTitle('day')).toBe('Day');
  });

  it('day label uses display format WITH weekday (DRY formatIsoForDisplay)', () => {
    // 2026-08-01 is Saturday
    const state: HomePeriodState = { mode: 'day', anchorIso: '2026-08-01' };
    const window = resolveHomePeriodWindow(state);
    expect(formatHomePeriodLabel(state, window, 'DD-MM-YYYY')).toBe(
      '01-08-2026 · Sat',
    );
    expect(formatHomePeriodLabel(state, window, 'DD-MMM-YYYY')).toBe(
      '01-Aug-2026 · Sat',
    );
  });

  it('week label is Mon–Sun range WITHOUT weekday', () => {
    const state: HomePeriodState = { mode: 'week', anchorIso: '2026-08-01' };
    const window = resolveHomePeriodWindow(state);
    expect(formatHomePeriodLabel(state, window, 'DD-MMM-YYYY')).toBe(
      '27-Jul-2026 to 02-Aug-2026',
    );
  });

  it('custom label has no weekday (only Day shows it)', () => {
    const state: HomePeriodState = {
      mode: 'custom',
      startIso: '2026-08-01',
      endIso: '2026-08-01',
    };
    const window = resolveHomePeriodWindow(state);
    expect(formatHomePeriodLabel(state, window, 'DD-MMM-YYYY')).toBe(
      '01-Aug-2026',
    );
    const range: HomePeriodState = {
      mode: 'custom',
      startIso: '2026-07-27',
      endIso: '2026-08-02',
    };
    expect(
      formatHomePeriodLabel(range, resolveHomePeriodWindow(range), 'DD-MMM-YYYY'),
    ).toBe('27-Jul-2026 to 02-Aug-2026');
  });

  it('all_time label', () => {
    const state: HomePeriodState = { mode: 'all_time' };
    const window = resolveHomePeriodWindow(state);
    expect(formatHomePeriodLabel(state, window, 'DD-MM-YYYY')).toBe(
      'All time',
    );
  });

  it('month label is human-readable English', () => {
    const state: HomePeriodState = { mode: 'month', anchorIso: '2026-08-15' };
    const window = resolveHomePeriodWindow(state);
    expect(formatHomePeriodLabel(state, window, 'DD-MM-YYYY')).toBe(
      'August 2026',
    );
  });
});

describe('home period data bounds', () => {
  it('empty books → today only', () => {
    expect(
      resolveHomePeriodDataBounds({
        openingAsOfDates: [],
        transactionDates: [],
        todayIso: '2026-08-03',
      }),
    ).toEqual({ minIso: '2026-08-03', maxIso: '2026-08-03' });
  });

  it('uses earliest opening / latest txn and never past today', () => {
    expect(
      resolveHomePeriodDataBounds({
        openingAsOfDates: ['2025-01-15', '2024-06-01'],
        transactionDates: ['2025-03-01', '2026-07-20'],
        todayIso: '2026-08-03',
      }),
    ).toEqual({ minIso: '2024-06-01', maxIso: '2026-07-20' });
  });

  it('caps front at today when data is future-dated', () => {
    expect(
      resolveHomePeriodDataBounds({
        openingAsOfDates: ['2026-01-01'],
        transactionDates: ['2026-12-01'],
        todayIso: '2026-08-03',
      }),
    ).toEqual({ minIso: '2026-01-01', maxIso: '2026-08-03' });
  });

  it('window overlap is inclusive on edges', () => {
    const bounds = { minIso: '2026-01-01', maxIso: '2026-03-31' };
    expect(
      homePeriodWindowOverlapsBounds(
        { bounded: true, startIso: '2026-03-01', endIso: '2026-03-31' },
        bounds,
      ),
    ).toBe(true);
    expect(
      homePeriodWindowOverlapsBounds(
        { bounded: true, startIso: '2026-04-01', endIso: '2026-04-30' },
        bounds,
      ),
    ).toBe(false);
    expect(
      homePeriodWindowOverlapsBounds(
        { bounded: true, startIso: '2025-12-01', endIso: '2025-12-31' },
        bounds,
      ),
    ).toBe(false);
  });

  it('step forward stops at last data day', () => {
    const bounds = { minIso: '2026-01-01', maxIso: '2026-08-01' };
    const onMax: HomePeriodState = { mode: 'day', anchorIso: '2026-08-01' };
    expect(stepHomePeriodWithinBounds(onMax, 1, bounds)).toEqual(onMax);
    expect(homePeriodCanStepInDirection(onMax, 1, bounds)).toBe(false);
    expect(homePeriodCanStepInDirection(onMax, -1, bounds)).toBe(true);
  });

  it('step backward stops at first data day', () => {
    const bounds = { minIso: '2026-01-01', maxIso: '2026-08-01' };
    const onMin: HomePeriodState = { mode: 'day', anchorIso: '2026-01-01' };
    expect(stepHomePeriodWithinBounds(onMin, -1, bounds)).toEqual(onMin);
    expect(homePeriodCanStepInDirection(onMin, -1, bounds)).toBe(false);
    expect(stepHomePeriodWithinBounds(onMin, 1, bounds)).toEqual({
      mode: 'day',
      anchorIso: '2026-01-02',
    });
  });

  it('month step allows a month that still overlaps books', () => {
    const bounds = { minIso: '2026-01-15', maxIso: '2026-03-10' };
    // February fully inside → ok; April starts after max → blocked
    const feb: HomePeriodState = { mode: 'month', anchorIso: '2026-02-01' };
    expect(homePeriodCanStepInDirection(feb, 1, bounds)).toBe(true);
    const mar: HomePeriodState = { mode: 'month', anchorIso: '2026-03-01' };
    // March overlaps (1–10), April does not
    expect(homePeriodCanStepInDirection(mar, 1, bounds)).toBe(false);
  });

  it('clamps future month anchor back onto last data day', () => {
    const bounds = { minIso: '2025-01-01', maxIso: '2026-07-20' };
    const future: HomePeriodState = { mode: 'month', anchorIso: '2026-08-01' };
    expect(clampHomePeriodStateToBounds(future, bounds)).toEqual({
      mode: 'month',
      anchorIso: '2026-07-20',
    });
  });

  it('clamps custom range into bounds', () => {
    const bounds = { minIso: '2026-02-01', maxIso: '2026-02-28' };
    expect(
      clampHomePeriodStateToBounds(
        {
          mode: 'custom',
          startIso: '2026-01-01',
          endIso: '2026-03-31',
        },
        bounds,
      ),
    ).toEqual({
      mode: 'custom',
      startIso: '2026-02-01',
      endIso: '2026-02-28',
    });
  });
});

describe('cold-start snap to latest data', () => {
  it('saved September month jumps to October when October has data', () => {
    const saved: HomePeriodState = { mode: 'month', anchorIso: '2026-09-10' };
    const bounds = { minIso: '2026-01-01', maxIso: '2026-10-05' };
    expect(snapHomePeriodToLatestData(saved, bounds)).toEqual({
      mode: 'month',
      anchorIso: '2026-10-05',
    });
  });

  it('stays on September when nothing newer exists', () => {
    const saved: HomePeriodState = { mode: 'month', anchorIso: '2026-09-10' };
    const bounds = { minIso: '2026-01-01', maxIso: '2026-09-28' };
    expect(snapHomePeriodToLatestData(saved, bounds)).toEqual(saved);
  });

  it('keeps day/week/year mode but moves the anchor to latest data', () => {
    const bounds = { minIso: '2026-01-01', maxIso: '2026-10-05' };
    expect(
      snapHomePeriodToLatestData(
        { mode: 'day', anchorIso: '2026-09-10' },
        bounds,
      ),
    ).toEqual({ mode: 'day', anchorIso: '2026-10-05' });
    expect(
      snapHomePeriodToLatestData(
        { mode: 'week', anchorIso: '2026-09-10' },
        bounds,
      ),
    ).toEqual({ mode: 'week', anchorIso: '2026-10-05' });
    expect(
      snapHomePeriodToLatestData(
        { mode: 'year', anchorIso: '2025-06-15' },
        bounds,
        4,
      ),
    ).toEqual({ mode: 'year', anchorIso: '2026-10-05' });
  });

  it('leaves custom and all_time untouched', () => {
    const bounds = { minIso: '2026-01-01', maxIso: '2026-10-05' };
    const custom: HomePeriodState = {
      mode: 'custom',
      startIso: '2026-09-01',
      endIso: '2026-09-30',
    };
    expect(snapHomePeriodToLatestData(custom, bounds)).toEqual(custom);
    const all: HomePeriodState = { mode: 'all_time' };
    expect(snapHomePeriodToLatestData(all, bounds)).toEqual(all);
  });
});
