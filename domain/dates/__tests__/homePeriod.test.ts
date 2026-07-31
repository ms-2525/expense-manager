import {
  homePeriodRange,
  isoDateInInclusiveRange,
  type HomePeriodKey,
} from '../homePeriod';

describe('homePeriodRange', () => {
  it('day is a single ISO date', () => {
    const r = homePeriodRange('day', new Date(2026, 6, 31));
    expect(r).toEqual({ startIso: '2026-07-31', endIso: '2026-07-31' });
  });

  it('week is Mon–Sun', () => {
    // Friday 31 Jul 2026 → week Mon 27 – Sun 2 Aug
    const r = homePeriodRange('week', new Date(2026, 6, 31));
    expect(r.startIso).toBe('2026-07-27');
    expect(r.endIso).toBe('2026-08-02');
  });

  it('month is calendar month', () => {
    const r = homePeriodRange('month', new Date(2026, 6, 15));
    expect(r).toEqual({ startIso: '2026-07-01', endIso: '2026-07-31' });
  });

  it('year uses April FY by default', () => {
    const inFy = homePeriodRange('year', new Date(2026, 6, 15));
    expect(inFy).toEqual({ startIso: '2026-04-01', endIso: '2027-03-31' });
    const beforeApril = homePeriodRange('year', new Date(2026, 1, 10));
    expect(beforeApril).toEqual({
      startIso: '2025-04-01',
      endIso: '2026-03-31',
    });
  });
});

describe('isoDateInInclusiveRange', () => {
  it('includes edges', () => {
    expect(isoDateInInclusiveRange('2026-07-01', '2026-07-01', '2026-07-31')).toBe(
      true,
    );
    expect(isoDateInInclusiveRange('2026-07-31', '2026-07-01', '2026-07-31')).toBe(
      true,
    );
    expect(isoDateInInclusiveRange('2026-06-30', '2026-07-01', '2026-07-31')).toBe(
      false,
    );
  });
});

/** Compile-time check HomePeriodKey export. */
const _keys: HomePeriodKey[] = ['day', 'week', 'month', 'year'];
void _keys;
