/**
 * Analysis drill routes on the root stack (`stackMotion.push`).
 * Scope chrome is search params so the stack screen seeds useAnalysis.
 */

import type { Href } from 'expo-router';

import {
  isAnalysisFlow,
  type AnalysisFlow,
  type AnalysisGrain,
} from '@/domain/analysis';
import {
  ANALYSIS_REPORT_IDS,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import type { AnalysisState } from '@/ui/analysis/useAnalysis';

export type AnalysisScopeParams = {
  grain: AnalysisGrain;
  accountId: string | null;
  accountName: string;
  flow: AnalysisFlow;
  periodCount: number;
  periodOffset: number;
  customStartIso: string | null;
  customEndIso: string | null;
  matrixCategoryId: string | null;
};

/** Params shared when opening a report or account matrix stack screen. */
export function analysisScopeToParams(
  scope: AnalysisScopeParams,
): Record<string, string> {
  return {
    grain: scope.grain,
    accountId: scope.accountId ?? '',
    accountName: scope.accountName,
    flow: scope.flow,
    periodCount: String(scope.periodCount),
    periodOffset: String(scope.periodOffset),
    customStartIso: scope.customStartIso ?? '',
    customEndIso: scope.customEndIso ?? '',
    matrixCategoryId: scope.matrixCategoryId ?? '',
  };
}

export function analysisScopeFromParams(
  params: Record<string, string | string[] | undefined>,
): Partial<AnalysisScopeParams> {
  const one = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const grain = one('grain') as AnalysisGrain | undefined;
  const flow = one('flow');
  const periodCountRaw = one('periodCount');
  const periodOffsetRaw = one('periodOffset');
  const accountId = one('accountId');
  const accountName = one('accountName');
  const matrixCategoryId = one('matrixCategoryId');
  const customStartIso = one('customStartIso');
  const customEndIso = one('customEndIso');

  const out: Partial<AnalysisScopeParams> = {};
  if (
    grain === 'day' ||
    grain === 'week' ||
    grain === 'month' ||
    grain === 'quarter' ||
    grain === 'year'
  ) {
    out.grain = grain;
  }
  // Presentation flows include All + investment (expense + category flag).
  if (flow != null && isAnalysisFlow(flow)) {
    out.flow = flow;
  }
  if (periodCountRaw != null && periodCountRaw !== '') {
    const n = Number(periodCountRaw);
    if (Number.isFinite(n)) out.periodCount = n;
  }
  if (periodOffsetRaw != null && periodOffsetRaw !== '') {
    const n = Number(periodOffsetRaw);
    if (Number.isFinite(n)) out.periodOffset = n;
  }
  if (accountId != null) {
    out.accountId = accountId === '' ? null : accountId;
  }
  if (accountName != null && accountName !== '') out.accountName = accountName;
  if (matrixCategoryId != null) {
    out.matrixCategoryId =
      matrixCategoryId === '' ? null : matrixCategoryId;
  }
  if (customStartIso != null && customStartIso !== '') {
    out.customStartIso = customStartIso;
  }
  if (customEndIso != null && customEndIso !== '') {
    out.customEndIso = customEndIso;
  }
  // Require both ends for custom mode; drop partials.
  if (
    (out.customStartIso != null && out.customEndIso == null) ||
    (out.customStartIso == null && out.customEndIso != null)
  ) {
    out.customStartIso = null;
    out.customEndIso = null;
  }
  return out;
}

export function isAnalysisReportId(value: string): value is AnalysisReportId {
  return (ANALYSIS_REPORT_IDS as readonly string[]).includes(value);
}

/** Stack href: open a report with current chrome scope. */
export function analysisReportHref(
  reportId: AnalysisReportId,
  scope: AnalysisScopeParams,
  extra?: { lockScope?: boolean },
): Href {
  return {
    pathname: '/analysis/report/[reportId]',
    params: {
      reportId,
      ...analysisScopeToParams(scope),
      ...(extra?.lockScope ? { lockScope: '1' } : {}),
    },
  } as Href;
}

/** Stack href: open per-account category matrix. */
export function analysisAccountHref(
  accountId: string,
  accountName: string,
  scope: AnalysisScopeParams,
  from: 'overview' | 'accounts',
): Href {
  return {
    pathname: '/analysis/account/[accountId]',
    params: {
      accountId,
      accountName,
      from,
      ...analysisScopeToParams(scope),
    },
  } as Href;
}

/** Stack href: hub “View all categories” (this-period expandable list). */
export function analysisAllCategoriesHref(scope: AnalysisScopeParams): Href {
  // Cast via unknown: typed routes lag until Expo regenerates after new files.
  return {
    pathname: '/analysis/all-categories',
    params: {
      ...analysisScopeToParams(scope),
    },
  } as unknown as Href;
}

export function scopeFromAnalysisState(
  state: Pick<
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
  >,
): AnalysisScopeParams {
  return {
    grain: state.grain,
    accountId: state.accountId,
    accountName: state.accountName,
    flow: state.flow,
    periodCount: state.periodCount,
    periodOffset: state.periodOffset,
    customStartIso: state.customStartIso,
    customEndIso: state.customEndIso,
    matrixCategoryId: state.matrixCategoryId,
  };
}
