/**
 * Full-page Analysis drill transaction list route (`/analysis/transactions`).
 * Builds href from the tapped query + Analysis scope; the route rebuilds the
 * exact same query from params and filters the latest lines on its own load.
 */

import type { Href } from 'expo-router';

import {
  isAnalysisFlow,
  type AnalysisBreakdownDimension,
  type AnalysisFlow,
  type CalendarSummaryKey,
  type InvestmentMatrixView,
} from '@/domain/analysis';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import {
  analysisScopeFromParams,
  analysisScopeToParams,
  isAnalysisReportId,
  type AnalysisScopeParams,
} from '@/ui/analysis/analysisRoutes';
import {
  CALENDAR_SUMMARY_SHEET_TITLES,
  type AnalysisTransactionSheetQuery,
} from '@/ui/analysis/analysisTransactionSheetQuery';

export type AnalysisDrillMode = 'overview' | 'report' | 'account-cats';

export type AnalysisDrillSeed = Partial<AnalysisScopeParams> & {
  calYear?: number;
  calMonth?: number;
};

export type AnalysisDrillContext = {
  mode: AnalysisDrillMode;
  reportId?: AnalysisReportId | null;
  focusAccountId?: string | null;
  focusAccountName?: string | null;
  lockScope?: boolean;
  scope: AnalysisScopeParams;
  calYear: number;
  calMonth: number;
};

export type ParsedAnalysisDrill = {
  mode: AnalysisDrillMode;
  reportId: AnalysisReportId | null;
  focusAccountId: string | null;
  focusAccountName: string | null;
  lockScope: boolean;
  seed: AnalysisDrillSeed;
  query: AnalysisTransactionSheetQuery;
};

type RawParams = Record<string, string | string[] | undefined>;

const DATE_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const ANALYSIS_MODES: readonly AnalysisDrillMode[] = [
  'overview',
  'report',
  'account-cats',
];
const LINE_SOURCES = ['scoped', 'focus-account'] as const;
const INVESTMENT_VIEWS: readonly InvestmentMatrixView[] = [
  'outflows',
  'inflows',
  'net',
];
const BREAKDOWN_DIMENSIONS: readonly AnalysisBreakdownDimension[] = [
  'payees',
  'modes',
  'tags',
];

function one(raw: RawParams, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function optString(raw: RawParams, key: string): string | null {
  const value = one(raw, key);
  return value != null && value.length > 0 ? value : null;
}

function isDateIso(value: string | null): value is string {
  return value != null && DATE_ISO_RE.test(value);
}

function isCalendarSummaryKey(value: string): value is CalendarSummaryKey {
  return Object.prototype.hasOwnProperty.call(
    CALENDAR_SUMMARY_SHEET_TITLES,
    value,
  );
}

/** Query → flat route params (comma lists for arrays; '' = null). */
export function analysisDrillQueryToParams(
  query: AnalysisTransactionSheetQuery,
): Record<string, string> {
  const common: Record<string, string> = {
    qkind: query.kind,
    title: query.title,
    subtitle: query.subtitle,
  };
  if (query.titleDateIso != null) {
    common.titleDateIso = query.titleDateIso;
  }
  if (query.kind === 'category-period') {
    return {
      ...common,
      categoryId: query.categoryId,
      subcategoryId: query.subcategoryId ?? '',
      startIso: query.startIso,
      endIso: query.endIso,
      qflow: query.flow,
      lineSource: query.lineSource,
      ...(query.investmentView != null
        ? { investmentView: query.investmentView }
        : {}),
    };
  }
  if (query.kind === 'calendar-day') {
    return { ...common, iso: query.iso };
  }
  if (query.kind === 'calendar-summary') {
    return {
      ...common,
      key: query.key,
      year: String(query.year),
      month: String(query.month),
    };
  }
  if (query.kind === 'cashback-rate') {
    return {
      ...common,
      accountIds: [...query.accountIds].join(','),
      percentBp: query.percentBp == null ? '' : String(query.percentBp),
      ...(query.rewardPointValuePaise != null
        ? { rewardPointValuePaise: String(query.rewardPointValuePaise) }
        : {}),
      ...(query.noRateOnly ? { noRateOnly: '1' } : {}),
      categoryId: query.categoryId ?? '',
      subcategoryId: query.subcategoryId ?? '',
      payeeId: query.payeeId ?? '',
      paymentModeId: query.paymentModeId ?? '',
      startIso: query.startIso,
      endIso: query.endIso,
    };
  }
  return {
    ...common,
    dimension: query.dimension,
    name: query.name,
    qflow: query.flow,
    startIso: query.startIso,
    endIso: query.endIso,
  };
}

export function analysisDrillHref(
  query: AnalysisTransactionSheetQuery,
  ctx: AnalysisDrillContext,
): Href {
  return {
    pathname: '/analysis/transactions',
    params: {
      ...analysisScopeToParams(ctx.scope),
      calYear: String(ctx.calYear),
      calMonth: String(ctx.calMonth),
      mode: ctx.mode,
      reportId: ctx.reportId ?? '',
      focusAccountId: ctx.focusAccountId ?? '',
      focusAccountName: ctx.focusAccountName ?? '',
      ...(ctx.lockScope ? { lockScope: '1' } : {}),
      ...analysisDrillQueryToParams(query),
    },
  } as unknown as Href;
}

/** Parse + validate route params; null = malformed (show not-found state). */
export function parseAnalysisDrillParams(
  raw: RawParams,
): ParsedAnalysisDrill | null {
  const kind = one(raw, 'qkind');
  const title = optString(raw, 'title');
  if (title == null) return null;
  const subtitle = one(raw, 'subtitle') ?? '';
  const titleDateIso = optString(raw, 'titleDateIso');
  let query: AnalysisTransactionSheetQuery;

  if (kind === 'category-period') {
    const categoryId = optString(raw, 'categoryId');
    const startIso = optString(raw, 'startIso');
    const endIso = optString(raw, 'endIso');
    const flow = one(raw, 'qflow');
    const lineSource = one(raw, 'lineSource');
    const investmentViewRaw = optString(raw, 'investmentView');
    if (
      categoryId == null ||
      !isDateIso(startIso) ||
      !isDateIso(endIso) ||
      flow == null ||
      !isAnalysisFlow(flow) ||
      (lineSource !== 'scoped' && lineSource !== 'focus-account') ||
      (investmentViewRaw != null &&
        !INVESTMENT_VIEWS.includes(investmentViewRaw as InvestmentMatrixView))
    ) {
      return null;
    }
    query = {
      kind: 'category-period',
      title,
      subtitle,
      ...(titleDateIso != null ? { titleDateIso } : {}),
      categoryId,
      subcategoryId: optString(raw, 'subcategoryId'),
      startIso,
      endIso,
      flow: flow as AnalysisFlow,
      lineSource: lineSource as (typeof LINE_SOURCES)[number],
      ...(investmentViewRaw != null
        ? { investmentView: investmentViewRaw as InvestmentMatrixView }
        : {}),
    };
  } else if (kind === 'calendar-day') {
    const iso = optString(raw, 'iso');
    if (!isDateIso(iso)) return null;
    query = {
      kind: 'calendar-day',
      title,
      subtitle,
      titleDateIso: titleDateIso ?? iso,
      iso,
    };
  } else if (kind === 'calendar-summary') {
    const key = one(raw, 'key');
    const year = Number(one(raw, 'year'));
    const month = Number(one(raw, 'month'));
    if (
      key == null ||
      !isCalendarSummaryKey(key) ||
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return null;
    }
    query = {
      kind: 'calendar-summary',
      title,
      subtitle,
      ...(titleDateIso != null ? { titleDateIso } : {}),
      key,
      year,
      month,
    };
  } else if (kind === 'cashback-rate') {
    const startIso = optString(raw, 'startIso');
    const endIso = optString(raw, 'endIso');
    const pctRaw = one(raw, 'percentBp');
    const pointRaw = optString(raw, 'rewardPointValuePaise');
    let percentBp: number | null = null;
    if (pctRaw != null && pctRaw !== '') {
      const n = Number(pctRaw);
      if (!Number.isFinite(n)) return null;
      percentBp = n;
    }
    let rewardPointValuePaise: number | undefined;
    if (pointRaw != null) {
      const n = Number(pointRaw);
      if (!Number.isFinite(n)) return null;
      rewardPointValuePaise = n;
    }
    if (!isDateIso(startIso) || !isDateIso(endIso)) return null;
    const accountIds = (one(raw, 'accountIds') ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
    const noRateOnly = one(raw, 'noRateOnly') === '1';
    query = {
      kind: 'cashback-rate',
      title,
      subtitle,
      ...(titleDateIso != null ? { titleDateIso } : {}),
      accountIds,
      percentBp,
      ...(rewardPointValuePaise != null ? { rewardPointValuePaise } : {}),
      ...(noRateOnly ? { noRateOnly: true } : {}),
      categoryId: optString(raw, 'categoryId'),
      subcategoryId: optString(raw, 'subcategoryId'),
      payeeId: optString(raw, 'payeeId'),
      paymentModeId: optString(raw, 'paymentModeId'),
      startIso,
      endIso,
    };
  } else if (kind === 'breakdown-field') {
    const dimension = one(raw, 'dimension');
    const name = optString(raw, 'name');
    const flow = one(raw, 'qflow');
    const startIso = optString(raw, 'startIso');
    const endIso = optString(raw, 'endIso');
    if (
      dimension == null ||
      !BREAKDOWN_DIMENSIONS.includes(dimension as AnalysisBreakdownDimension) ||
      name == null ||
      flow == null ||
      !isAnalysisFlow(flow) ||
      !isDateIso(startIso) ||
      !isDateIso(endIso)
    ) {
      return null;
    }
    query = {
      kind: 'breakdown-field',
      title,
      subtitle,
      ...(titleDateIso != null ? { titleDateIso } : {}),
      dimension: dimension as AnalysisBreakdownDimension,
      name,
      flow: flow as AnalysisFlow,
      startIso,
      endIso,
    };
  } else {
    return null;
  }

  const modeRaw = one(raw, 'mode');
  const mode = ANALYSIS_MODES.includes(modeRaw as AnalysisDrillMode)
    ? (modeRaw as AnalysisDrillMode)
    : 'overview';
  const reportIdRaw = optString(raw, 'reportId');
  const reportId =
    reportIdRaw != null && isAnalysisReportId(reportIdRaw)
      ? reportIdRaw
      : null;
  const calYearRaw = one(raw, 'calYear');
  const calMonthRaw = one(raw, 'calMonth');
  const calYear = calYearRaw != null && calYearRaw !== '' ? Number(calYearRaw) : undefined;
  const calMonth =
    calMonthRaw != null && calMonthRaw !== '' ? Number(calMonthRaw) : undefined;
  const seed: AnalysisDrillSeed = analysisScopeFromParams(raw);
  if (
    calYear != null &&
    Number.isInteger(calYear) &&
    calMonth != null &&
    Number.isInteger(calMonth) &&
    calMonth >= 1 &&
    calMonth <= 12
  ) {
    seed.calYear = calYear;
    seed.calMonth = calMonth;
  }

  return {
    mode,
    reportId,
    focusAccountId: optString(raw, 'focusAccountId'),
    focusAccountName: optString(raw, 'focusAccountName'),
    lockScope: one(raw, 'lockScope') === '1',
    seed,
    query,
  };
}
