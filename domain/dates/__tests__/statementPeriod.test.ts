import {
  parseBillingCycleDayInput,
  statementPeriodFromBillingCycleDay,
} from '../statementPeriod';

describe('statementPeriodFromBillingCycleDay', () => {
  it('maps day 15 to 16 previous → 15 current', () => {
    expect(statementPeriodFromBillingCycleDay(15)).toBe(
      '16 of previous month to 15 of current month',
    );
  });

  it('maps day 1 to 2 previous → 1 current', () => {
    expect(statementPeriodFromBillingCycleDay(1)).toBe(
      '2 of previous month to 1 of current month',
    );
  });

  it('maps day 31 without inventing day 32', () => {
    expect(statementPeriodFromBillingCycleDay(31)).toBe(
      '1 of current month to 31 of current month',
    );
  });

  it('rejects out of range', () => {
    expect(statementPeriodFromBillingCycleDay(0)).toBeNull();
    expect(statementPeriodFromBillingCycleDay(32)).toBeNull();
    expect(statementPeriodFromBillingCycleDay(15.5)).toBeNull();
  });
});

describe('parseBillingCycleDayInput', () => {
  it('parses valid day text', () => {
    expect(parseBillingCycleDayInput('15')).toBe(15);
    expect(parseBillingCycleDayInput(' 1 ')).toBe(1);
  });

  it('returns null for empty or invalid', () => {
    expect(parseBillingCycleDayInput('')).toBeNull();
    expect(parseBillingCycleDayInput('abc')).toBeNull();
    expect(parseBillingCycleDayInput('0')).toBeNull();
    expect(parseBillingCycleDayInput('32')).toBeNull();
  });
});
