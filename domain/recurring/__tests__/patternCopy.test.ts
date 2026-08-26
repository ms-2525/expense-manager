import {
  recurringPatternSummary,
  recurringPatternTitle,
} from '../patternCopy';

describe('recurringPatternTitle', () => {
  it('matches the Settings form option labels', () => {
    expect(recurringPatternTitle('daily')).toBe('Daily');
    expect(recurringPatternTitle('weekly_once')).toBe('Weekly (one day)');
    expect(recurringPatternTitle('weekly_multi')).toBe(
      'Weekly (multiple days)',
    );
    expect(recurringPatternTitle('monthly_once')).toBe('Monthly');
    expect(recurringPatternTitle('annually_once')).toBe('Annually');
  });
});

describe('recurringPatternSummary', () => {
  it('describes each pattern the same way as the Recurring list', () => {
    expect(recurringPatternSummary({ pattern: 'daily' })).toBe('Every day');
    expect(
      recurringPatternSummary({ pattern: 'weekly_once', weeklyWeekday: 0 }),
    ).toBe('Every Mon');
    expect(
      recurringPatternSummary({
        pattern: 'weekly_multi',
        weeklyDaysMask: 0b0000101,
      }),
    ).toBe('Mon, Wed');
    expect(
      recurringPatternSummary({ pattern: 'monthly_once', monthDay: 15 }),
    ).toBe('Monthly on day 15');
    expect(
      recurringPatternSummary({
        pattern: 'annually_once',
        annualMonth: 3,
        annualDay: 25,
      }),
    ).toBe('Every Mar 25');
  });
});
