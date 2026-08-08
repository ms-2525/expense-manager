import {
  collectRecurringTemplateRuleIssues,
  type RecurringTemplateRulesInput,
} from '../validateTemplate';

function base(
  partial: Partial<RecurringTemplateRulesInput> = {},
): RecurringTemplateRulesInput {
  return {
    name: 'Rent',
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: 15_000_00,
    transferAmountMinor: 0,
    outflowAccountId: 'acct-a',
    inflowAccountId: null,
    categoryId: 'cat-housing',
    subcategoryId: null,
    pattern: 'monthly_once',
    monthDay: 1,
    startDate: '2026-01-01',
    endDate: null,
    ...partial,
  };
}

describe('collectRecurringTemplateRuleIssues', () => {
  it('accepts a valid monthly expense template', () => {
    expect(collectRecurringTemplateRuleIssues(base())).toEqual([]);
  });

  it('requires name', () => {
    const issues = collectRecurringTemplateRuleIssues(base({ name: '  ' }));
    expect(issues.some((m) => /name is required/i.test(m))).toBe(true);
  });

  it('rejects name longer than 120 chars', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({ name: 'x'.repeat(121) }),
    );
    expect(issues.some((m) => /too long/i.test(m))).toBe(true);
  });

  it('requires weekday for weekly_once', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({
        pattern: 'weekly_once',
        weeklyWeekday: null,
        monthDay: null,
      }),
    );
    expect(issues.some((m) => /weekday/i.test(m))).toBe(true);
  });

  it('requires at least one weekday for weekly_multi', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({
        pattern: 'weekly_multi',
        weeklyDaysMask: 0,
        monthDay: null,
      }),
    );
    expect(issues.some((m) => /at least one weekday/i.test(m))).toBe(true);
  });

  it('requires month day 1–31 for monthly_once', () => {
    expect(
      collectRecurringTemplateRuleIssues(base({ monthDay: 0 })).some((m) =>
        /day of the month/i.test(m),
      ),
    ).toBe(true);
    expect(
      collectRecurringTemplateRuleIssues(base({ monthDay: 32 })).some((m) =>
        /day of the month/i.test(m),
      ),
    ).toBe(true);
  });

  it('requires month and day for annually_once', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({
        pattern: 'annually_once',
        monthDay: null,
        annualMonth: null,
        annualDay: null,
      }),
    );
    expect(issues.some((m) => /month/i.test(m))).toBe(true);
    expect(issues.some((m) => /day for annual/i.test(m))).toBe(true);
  });

  it('rejects invalid start date and end before start', () => {
    expect(
      collectRecurringTemplateRuleIssues(base({ startDate: 'not-a-date' })).some(
        (m) => /date/i.test(m),
      ),
    ).toBe(true);
    expect(
      collectRecurringTemplateRuleIssues(
        base({ startDate: '2026-06-01', endDate: '2026-05-01' }),
      ).some((m) => /end date must be on or after/i.test(m)),
    ).toBe(true);
  });

  it('rejects invalid pattern string', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({ pattern: 'every_blue_moon' }),
    );
    expect(issues.some((m) => /repeat pattern/i.test(m))).toBe(true);
  });

  it('inherits transaction amount/account rules (expense needs account)', () => {
    const issues = collectRecurringTemplateRuleIssues(
      base({ outflowAccountId: null }),
    );
    expect(issues.some((m) => /account is required/i.test(m))).toBe(true);
  });

  it('accepts daily with no pattern-specific fields', () => {
    expect(
      collectRecurringTemplateRuleIssues(
        base({ pattern: 'daily', monthDay: null }),
      ),
    ).toEqual([]);
  });

  it('accepts end date equal to start', () => {
    expect(
      collectRecurringTemplateRuleIssues(
        base({ startDate: '2026-03-01', endDate: '2026-03-01' }),
      ),
    ).toEqual([]);
  });
});
