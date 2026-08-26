import { budgetPeriodRangeCopy } from '../ui/budgetPeriodRange';

describe('budgetPeriodRangeCopy', () => {
  it('uses the Settings date format with the shared to glue', () => {
    expect(
      budgetPeriodRangeCopy('2026-08-01', '2026-08-31', 'DD-MM-YYYY', 'month'),
    ).toBe('01-08-2026 to 31-08-2026');
    expect(
      budgetPeriodRangeCopy('2026-08-01', '2026-08-31', 'DD-MMM-YYYY', 'month'),
    ).toBe('01-Aug-2026 to 31-Aug-2026');
    expect(
      budgetPeriodRangeCopy('2026-08-01', '2026-08-31', 'YYYY-MM-DD', 'week'),
    ).toBe('2026-08-01 to 2026-08-31');
  });

  it('appends the weekday on the day grain only (Settings · Wed)', () => {
    expect(
      budgetPeriodRangeCopy('2026-01-05', '2026-01-05', 'DD-MM-YYYY', 'day'),
    ).toBe('05-01-2026 · Mon');
    expect(
      budgetPeriodRangeCopy('2026-01-05', '2026-01-05', 'DD-MMM-YYYY', 'day'),
    ).toBe('05-Jan-2026 · Mon');
  });

  it('does not put a weekday on a one-day-shaped week/month range', () => {
    expect(
      budgetPeriodRangeCopy('2026-01-05', '2026-01-05', 'DD-MM-YYYY', 'week'),
    ).toBe('05-01-2026');
  });
});
