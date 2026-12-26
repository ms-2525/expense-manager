import type { AnalysisScopeParams } from '../analysisRoutes';
import type { AnalysisTransactionSheetQuery } from '../analysisTransactionSheetQuery';
import {
  analysisDrillHref,
  parseAnalysisDrillParams,
  type AnalysisDrillContext,
} from '../analysisDrillRoute';

const scope: AnalysisScopeParams = {
  grain: 'month',
  accountId: 'acc1',
  accountName: 'HDFC',
  flow: 'expense',
  periodCount: 3,
  periodOffset: -1,
  customStartIso: null,
  customEndIso: null,
  matrixCategoryId: null,
};

const ctx: AnalysisDrillContext = {
  mode: 'report',
  reportId: 'cashflow',
  focusAccountId: 'acc2',
  focusAccountName: 'SBI',
  lockScope: true,
  scope,
  calYear: 2026,
  calMonth: 8,
};

function paramsOf(href: ReturnType<typeof analysisDrillHref>) {
  return (href as unknown as { params: Record<string, string> }).params;
}

function roundTrip(query: AnalysisTransactionSheetQuery) {
  const parsed = parseAnalysisDrillParams(
    paramsOf(analysisDrillHref(query, ctx)),
  );
  return parsed;
}

describe('analysisDrillRoute', () => {
  it('round-trips a category-period query and keeps scope flow separate from query flow', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'category-period',
      title: 'Food · Lunch',
      subtitle: 'All flows · Aug 2026 · HDFC',
      categoryId: 'c1',
      subcategoryId: 's1',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
      flow: 'all',
      lineSource: 'focus-account',
      investmentView: 'net',
    };
    const parsed = roundTrip(query);
    expect(parsed).not.toBeNull();
    expect(parsed!.query).toEqual(query);
    expect(parsed!.seed.flow).toBe('expense');
    expect(parsed!.seed.calYear).toBe(2026);
    expect(parsed!.seed.calMonth).toBe(8);
    expect(parsed!.lockScope).toBe(true);
    expect(parsed!.mode).toBe('report');
    expect(parsed!.reportId).toBe('cashflow');
    expect(parsed!.focusAccountId).toBe('acc2');
    expect(parsed!.focusAccountName).toBe('SBI');
  });

  it('round-trips calendar-day and calendar-summary queries', () => {
    const dayQuery: AnalysisTransactionSheetQuery = {
      kind: 'calendar-day',
      title: '2026-08-10',
      subtitle: '',
      titleDateIso: '2026-08-10',
      iso: '2026-08-10',
    };
    expect(roundTrip(dayQuery)?.query).toEqual(dayQuery);

    const summaryQuery: AnalysisTransactionSheetQuery = {
      kind: 'calendar-summary',
      title: 'Outflow',
      subtitle: 'Aug 2026 · HDFC',
      key: 'outflow',
      year: 2026,
      month: 8,
    };
    expect(roundTrip(summaryQuery)?.query).toEqual(summaryQuery);
  });

  it('round-trips cashback-rate and breakdown-field queries', () => {
    const cashbackQuery: AnalysisTransactionSheetQuery = {
      kind: 'cashback-rate',
      title: 'Amazon · UPI',
      subtitle: 'ICICI · 5% · Apr – Aug 2026',
      accountIds: ['a1', 'a2'],
      percentBp: 500,
      rewardPointValuePaise: 100,
      categoryId: 'c1',
      subcategoryId: null,
      payeeId: 'p1',
      paymentModeId: null,
      startIso: '2026-04-01',
      endIso: '2026-08-31',
    };
    expect(roundTrip(cashbackQuery)?.query).toEqual(cashbackQuery);

    const noRateQuery: AnalysisTransactionSheetQuery = {
      ...cashbackQuery,
      percentBp: null,
      noRateOnly: true,
    };
    expect(roundTrip(noRateQuery)?.query).toEqual(noRateQuery);

    const breakdownQuery: AnalysisTransactionSheetQuery = {
      kind: 'breakdown-field',
      title: 'No payee',
      subtitle: 'Expense · Aug 2026 · All accounts · by amount',
      dimension: 'payees',
      name: 'No payee',
      flow: 'income',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    expect(roundTrip(breakdownQuery)?.query).toEqual(breakdownQuery);
  });

  it('returns null for malformed params', () => {
    const base = paramsOf(
      analysisDrillHref(
        {
          kind: 'category-period',
          title: 'Food',
          subtitle: '',
          categoryId: 'c1',
          subcategoryId: null,
          startIso: '2026-08-01',
          endIso: '2026-08-31',
          flow: 'expense',
          lineSource: 'scoped',
        },
        ctx,
      ),
    );
    expect(parseAnalysisDrillParams({ ...base, qkind: 'nope' })).toBeNull();
    expect(parseAnalysisDrillParams({ ...base, title: '' })).toBeNull();
    expect(parseAnalysisDrillParams({ ...base, startIso: '08/2026' })).toBeNull();
    expect(parseAnalysisDrillParams({ ...base, qflow: 'bogus' })).toBeNull();
    expect(
      parseAnalysisDrillParams({ ...base, lineSource: 'elsewhere' }),
    ).toBeNull();
    expect(
      parseAnalysisDrillParams({ ...base, investmentView: 'sideways' }),
    ).toBeNull();

    const summary = paramsOf(
      analysisDrillHref(
        {
          kind: 'calendar-summary',
          title: 'Net',
          subtitle: '',
          key: 'net',
          year: 2026,
          month: 8,
        },
        ctx,
      ),
    );
    expect(parseAnalysisDrillParams({ ...summary, month: '13' })).toBeNull();
    expect(parseAnalysisDrillParams({ ...summary, key: 'unknown' })).toBeNull();

    const breakdown = paramsOf(
      analysisDrillHref(
        {
          kind: 'breakdown-field',
          title: 'Tags',
          subtitle: '',
          dimension: 'tags',
          name: 'trip',
          flow: 'expense',
          startIso: '2026-08-01',
          endIso: '2026-08-31',
        },
        ctx,
      ),
    );
    expect(
      parseAnalysisDrillParams({ ...breakdown, dimension: 'random' }),
    ).toBeNull();
  });
});
