import {
  analysisPeriodAfterAccountFilter,
  isCreditCardStatementCyclePeriod,
  statementCycleStepAvailability,
} from '../analysisAccountPeriod';

const card = { isCreditCard: true, billingCycleDay: 15 };
const bank = { isCreditCard: false, billingCycleDay: null };

describe('analysisPeriodAfterAccountFilter', () => {
  it('sets a credit card to the statement cycle containing the period start', () => {
    const result = analysisPeriodAfterAccountFilter({
      account: card,
      anchorIso: '2026-08-01',
      grain: 'month',
      periodOffset: 7,
      periodCount: 4,
      isCustom: false,
      savedMonthPeriodOffset: null,
    });
    expect(result.period).toEqual({
      grain: 'month',
      customStartIso: '2026-07-16',
      customEndIso: '2026-08-15',
      periodOffset: 0,
      periodCount: 1,
    });
    expect(result.savedMonthPeriodOffset).toBe(7);
  });

  it('restores the saved month when leaving a card for All accounts', () => {
    const result = analysisPeriodAfterAccountFilter({
      account: null,
      anchorIso: '2026-09-15',
      grain: 'month',
      periodOffset: 0,
      periodCount: 1,
      isCustom: true,
      savedMonthPeriodOffset: 7,
    });
    expect(result.period).toEqual({
      grain: 'month',
      customStartIso: null,
      customEndIso: null,
      periodOffset: 7,
      periodCount: 1,
    });
    expect(result.savedMonthPeriodOffset).toBeNull();
  });

  it('keeps the current month offset when picking a non-card from month grain', () => {
    const result = analysisPeriodAfterAccountFilter({
      account: bank,
      anchorIso: '2026-08-01',
      grain: 'month',
      periodOffset: 7,
      periodCount: 4,
      isCustom: false,
      savedMonthPeriodOffset: null,
    });
    expect(result.period.grain).toBe('month');
    expect(result.period.customStartIso).toBeNull();
    expect(result.period.periodOffset).toBe(7);
  });

  it('treats a credit card with no billing day as a non-card', () => {
    const result = analysisPeriodAfterAccountFilter({
      account: { isCreditCard: true, billingCycleDay: null },
      anchorIso: '2026-08-01',
      grain: 'month',
      periodOffset: 2,
      periodCount: 1,
      isCustom: false,
      savedMonthPeriodOffset: null,
    });
    expect(result.period.customStartIso).toBeNull();
    expect(result.period.periodOffset).toBe(2);
  });

  it('treats a matching custom range as a steppable statement cycle', () => {
    expect(
      isCreditCardStatementCyclePeriod({
        account: card,
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
      }),
    ).toBe(true);
    const step = statementCycleStepAvailability({
      startIso: '2026-07-16',
      endIso: '2026-08-15',
      billingCycleDay: 15,
      asOfIso: '2026-08-30',
    });
    expect(step.canOlder).toBe(true);
    expect(step.canNewer).toBe(true);
  });

  it('hides newer ‹ › when already on the open cycle', () => {
    const step = statementCycleStepAvailability({
      startIso: '2026-08-16',
      endIso: '2026-09-15',
      billingCycleDay: 15,
      asOfIso: '2026-08-30',
    });
    expect(step.canNewer).toBe(false);
    expect(step.canOlder).toBe(true);
  });
});
