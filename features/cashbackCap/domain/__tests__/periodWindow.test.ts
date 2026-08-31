import {
  capCoverageSpan,
  capPeriodWindowForDate,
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
});
