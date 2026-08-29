import {
  analysisReportHref,
  analysisScopeFromParams,
  analysisScopeToParams,
  scopeFromAnalysisState,
} from '../analysisRoutes';
import type { AnalysisState } from '../useAnalysis';

describe('analysisScopeFromParams', () => {
  it('seeds presentation flow investment (not only stored types)', () => {
    const seed = analysisScopeFromParams({ flow: 'investment' });
    expect(seed.flow).toBe('investment');
  });

  it('still seeds all | expense | income | transfer', () => {
    expect(analysisScopeFromParams({ flow: 'all' }).flow).toBe('all');
    expect(analysisScopeFromParams({ flow: 'expense' }).flow).toBe('expense');
    expect(analysisScopeFromParams({ flow: 'income' }).flow).toBe('income');
    expect(analysisScopeFromParams({ flow: 'transfer' }).flow).toBe('transfer');
  });

  it('ignores unknown flow strings', () => {
    expect(analysisScopeFromParams({ flow: 'savings' }).flow).toBeUndefined();
    expect(analysisScopeFromParams({}).flow).toBeUndefined();
  });

  it('round-trips investment through scope params (hub → stack)', () => {
    const state = {
      grain: 'month' as const,
      accountId: null,
      accountName: 'All accounts',
      flow: 'investment' as const,
      periodCount: 4,
      periodOffset: 0,
      customStartIso: null,
      customEndIso: null,
      matrixCategoryId: null,
    } satisfies Pick<
      AnalysisState,
      | 'grain'
      | 'accountId'
      | 'accountName'
      | 'flow'
      | 'periodCount'
      | 'periodOffset'
      | 'customStartIso'
      | 'customEndIso'
      | 'matrixCategoryId'
    >;
    const params = analysisScopeToParams(scopeFromAnalysisState(state));
    expect(params.flow).toBe('investment');
    expect(analysisScopeFromParams(params).flow).toBe('investment');
  });

  it('can lock scope on a cashback-rates report href (card statement doorway)', () => {
    const href = analysisReportHref(
      'cashback-rates',
      {
        grain: 'month',
        accountId: 'card-1',
        accountName: 'CC_AXIS ACE',
        flow: 'all',
        periodCount: 1,
        periodOffset: 0,
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
        matrixCategoryId: null,
      },
      { lockScope: true },
    );
    expect(href).toEqual({
      pathname: '/analysis/report/[reportId]',
      params: expect.objectContaining({
        reportId: 'cashback-rates',
        accountId: 'card-1',
        accountName: 'CC_AXIS ACE',
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
        lockScope: '1',
        flow: 'all',
      }),
    });
  });
});
