import {
  BILLING_CYCLE_DAY_HINT,
  parseBillingCycleDayInput,
  statementPeriodFromBillingCycleDay,
  statementPeriodLiveLabel,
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

describe('statementPeriodLiveLabel', () => {
  it('adds a bracketed dated e.g. like payment grace', () => {
    expect(statementPeriodLiveLabel(15, 'DD-MM-YYYY', '2026-03-10')).toBe(
      'Statement period: 16 of previous month to 15 of current month (e.g. 16-02-2026 to 15-03-2026)',
    );
  });

  it('uses the Settings date format for the example range', () => {
    const mmDd = statementPeriodLiveLabel(15, 'MM-DD-YYYY', '2026-03-10');
    expect(mmDd).toContain('(e.g. 02-16-2026 to 03-15-2026)');
    expect(mmDd).not.toContain('16 Feb');

    const iso = statementPeriodLiveLabel(15, 'YYYY-MM-DD', '2026-03-10');
    expect(iso).toContain('(e.g. 2026-02-16 to 2026-03-15)');
  });

  it('clamps cycle day 31 in April without inventing 31 Apr or 30 Mar', () => {
    // Close 30 Apr; previous close is 31 Mar (not 30 Mar from close-minus-month).
    const label = statementPeriodLiveLabel(31, 'DD-MM-YYYY', '2026-04-01');
    expect(label).toContain('1 of current month to 31 of current month');
    expect(label).toContain('(e.g. 01-04-2026 to 30-04-2026)');
  });

  it('returns null when the cycle day is invalid', () => {
    expect(statementPeriodLiveLabel(0, 'DD-MM-YYYY', '2026-03-10')).toBeNull();
  });
});

describe('BILLING_CYCLE_DAY_HINT', () => {
  it('puts e.g. in the FieldLabel brackets like payment grace', () => {
    expect(BILLING_CYCLE_DAY_HINT).toBe('1–31, e.g. 15');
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
