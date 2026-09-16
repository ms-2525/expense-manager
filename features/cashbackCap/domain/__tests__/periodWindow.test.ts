import { CASHBACK_CAP_PERIOD_KINDS } from '../types';
import {
  capCoverageSpan,
  capPeriodWindowForDate,
  isCashbackCapPeriodKind,
  listCapPeriodsIntersectingRange,
} from '../periodWindow';

describe('statement-aligned multi-cycle windows', () => {
  const billingDay = 15;

  it('puts two spends in the same August statement into one 3-cycle bucket', () => {
    const beforeClose = capPeriodWindowForDate({
      periodKind: 'statement_quarter',
      dateIso: '2026-08-10',
      billingCycleDay: billingDay,
      fyStartMonth: 4,
    });
    const afterClose = capPeriodWindowForDate({
      periodKind: 'statement_quarter',
      dateIso: '2026-08-20',
      billingCycleDay: billingDay,
      fyStartMonth: 4,
    });
    expect(beforeClose).toEqual({
      startIso: '2026-06-16',
      endIso: '2026-09-15',
    });
    expect(afterClose).toEqual(beforeClose);
  });

  it('does not overlap adjacent statement quarters', () => {
    const q2 = capPeriodWindowForDate({
      periodKind: 'statement_quarter',
      dateIso: '2026-05-20',
      billingCycleDay: billingDay,
      fyStartMonth: 4,
    });
    const q3 = capPeriodWindowForDate({
      periodKind: 'statement_quarter',
      dateIso: '2026-08-10',
      billingCycleDay: billingDay,
      fyStartMonth: 4,
    });
    expect(q2).toEqual({ startIso: '2026-03-16', endIso: '2026-06-15' });
    expect(q3).toEqual({ startIso: '2026-06-16', endIso: '2026-09-15' });
    expect(q2!.endIso < q3!.startIso).toBe(true);
  });
});

describe('calendar / FY cap windows', () => {
  it('calendar year is 1 Jan–31 Dec', () => {
    expect(
      capPeriodWindowForDate({
        periodKind: 'calendar_year',
        dateIso: '2026-08-10',
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2026-01-01', endIso: '2026-12-31' });
  });

  it('April FY quarter for August is 1 Jul–30 Sep', () => {
    expect(
      capPeriodWindowForDate({
        periodKind: 'fy_quarter',
        dateIso: '2026-08-10',
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2026-07-01', endIso: '2026-09-30' });
  });

  it.each([
    ['calendar_month', '2026-08-10', { startIso: '2026-08-01', endIso: '2026-08-31' }],
    ['calendar_quarter', '2026-08-10', { startIso: '2026-07-01', endIso: '2026-09-30' }],
    ['calendar_half', '2026-08-10', { startIso: '2026-07-01', endIso: '2026-12-31' }],
    ['calendar_half', '2026-03-10', { startIso: '2026-01-01', endIso: '2026-06-30' }],
    ['fy_half', '2026-08-10', { startIso: '2026-04-01', endIso: '2026-09-30' }],
  ] as const)('%s on %s', (periodKind, dateIso, expected) => {
    expect(
      capPeriodWindowForDate({
        periodKind,
        dateIso,
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual(expected);
  });

  it('statement month is the billing cycle containing the date', () => {
    expect(
      capPeriodWindowForDate({
        periodKind: 'statement_month',
        dateIso: '2026-08-10',
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2026-07-16', endIso: '2026-08-15' });
  });

  it('statement half and year are non-overlapping groups aligned to close month', () => {
    expect(
      capPeriodWindowForDate({
        periodKind: 'statement_half',
        dateIso: '2026-08-10',
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2026-06-16', endIso: '2026-12-15' });
    expect(
      capPeriodWindowForDate({
        periodKind: 'statement_year',
        dateIso: '2026-08-10',
        billingCycleDay: 15,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2025-12-16', endIso: '2026-12-15' });
  });

  it('statement kinds return null without a billing day; calendar kinds still resolve', () => {
    expect(
      capPeriodWindowForDate({
        periodKind: 'statement_month',
        dateIso: '2026-08-10',
        billingCycleDay: null,
        fyStartMonth: 4,
      }),
    ).toBeNull();
    expect(
      capPeriodWindowForDate({
        periodKind: 'calendar_month',
        dateIso: '2026-08-10',
        billingCycleDay: null,
        fyStartMonth: 4,
      }),
    ).toEqual({ startIso: '2026-08-01', endIso: '2026-08-31' });
  });
});

describe('isCashbackCapPeriodKind', () => {
  it('accepts every stored kind and rejects junk', () => {
    for (const kind of CASHBACK_CAP_PERIOD_KINDS) {
      expect(isCashbackCapPeriodKind(kind)).toBe(true);
    }
    expect(isCashbackCapPeriodKind('month')).toBe(false);
    expect(isCashbackCapPeriodKind('')).toBe(false);
  });
});

describe('capCoverageSpan', () => {
  it('widens a December filter to the calendar year of a yearly rule', () => {
    const span = capCoverageSpan({
      rules: [{ periodKind: 'calendar_year', accountId: 'card1' }],
      rangeStartIso: '2026-12-01',
      rangeEndIso: '2026-12-31',
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
    });
    expect(span).toEqual({ startIso: '2026-01-01', endIso: '2026-12-31' });
  });

  it('lists non-overlapping statement quarters covering a year', () => {
    const periods = listCapPeriodsIntersectingRange({
      periodKind: 'statement_quarter',
      rangeStartIso: '2026-01-01',
      rangeEndIso: '2026-12-31',
      billingCycleDay: 15,
      fyStartMonth: 4,
    });
    const starts = periods.map((p) => p.startIso);
    expect(new Set(starts).size).toBe(starts.length);
    for (let i = 1; i < periods.length; i++) {
      expect(periods[i - 1]!.endIso < periods[i]!.startIso).toBe(true);
    }
  });

  it('lists twelve calendar months for a year and nothing for a statement rule with no billing day', () => {
    const months = listCapPeriodsIntersectingRange({
      periodKind: 'calendar_month',
      rangeStartIso: '2026-01-01',
      rangeEndIso: '2026-12-31',
      billingCycleDay: null,
      fyStartMonth: 4,
    });
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ startIso: '2026-01-01', endIso: '2026-01-31' });
    expect(months[11]).toEqual({ startIso: '2026-12-01', endIso: '2026-12-31' });

    expect(
      listCapPeriodsIntersectingRange({
        periodKind: 'statement_month',
        rangeStartIso: '2026-01-01',
        rangeEndIso: '2026-12-31',
        billingCycleDay: null,
        fyStartMonth: 4,
      }),
    ).toEqual([]);
  });

  it('walks calendar year and FY half backward across the filter', () => {
    const years = listCapPeriodsIntersectingRange({
      periodKind: 'calendar_year',
      rangeStartIso: '2025-06-01',
      rangeEndIso: '2026-06-30',
      billingCycleDay: 15,
      fyStartMonth: 4,
    });
    expect(years.map((p) => p.startIso)).toEqual(['2025-01-01', '2026-01-01']);

    const halves = listCapPeriodsIntersectingRange({
      periodKind: 'fy_half',
      rangeStartIso: '2026-04-01',
      rangeEndIso: '2026-09-30',
      billingCycleDay: 15,
      fyStartMonth: 4,
    });
    expect(halves).toEqual([{ startIso: '2026-04-01', endIso: '2026-09-30' }]);
  });
});
