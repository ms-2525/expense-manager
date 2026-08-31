/**
 * Load cap data + apply to analysis cashback report totals.
 */

import {
  cashbackReportSourceLines,
  type AnalysisFlow,
  type CashbackReport,
} from '@/domain/analysis';
import {
  filterAnalysisLinesHiddenArchived,
  lineTouchesAccount,
  type AnalysisLine,
} from '@/domain/analysis/lines';
import { listAnalysisLines } from '@/storage/local/analysis';
import type { AppDatabase } from '@/storage/local/dbWrite';

import { applyCashbackCaps, capCoverageSpan } from '../domain';
import type { CashbackCapApplyResult } from '../domain';
import {
  listCashbackCapPeriodOverrides,
  listCashbackCapRules,
} from '../storage/store';
import { cashbackCapLinesFromAnalysis } from './lines';

export type CashbackCapReportContext = {
  capResult: CashbackCapApplyResult;
  adjustedReport: CashbackReport;
};

/** Account / hide-archived, then the shared Cashback earn line filter. */
export function filterLinesForCashbackCapReport(
  lines: readonly AnalysisLine[],
  args: {
    accountFilterId?: string | null;
    hideArchivedAccounts?: boolean;
    flow?: AnalysisFlow;
  },
): AnalysisLine[] {
  const visible = filterAnalysisLinesHiddenArchived(
    lines,
    args.hideArchivedAccounts === true,
  );
  const scoped =
    args.accountFilterId != null && args.accountFilterId !== ''
      ? visible.filter((line) => lineTouchesAccount(line, args.accountFilterId!))
      : visible;
  return cashbackReportSourceLines(scoped, args.flow ?? 'all');
}

export async function buildCashbackCapReportContext(args: {
  db: AppDatabase;
  userId: string;
  lines: readonly AnalysisLine[];
  report: CashbackReport;
  windowStartIso: string;
  windowEndIso: string;
  fyStartMonth: number;
  accountBillingDays: ReadonlyMap<string, number | null>;
  accountFilterId?: string | null;
  hideArchivedAccounts?: boolean;
  flow?: AnalysisFlow;
}): Promise<CashbackCapReportContext> {
  const [rules, overrides] = await Promise.all([
    listCashbackCapRules(args.db, args.userId),
    listCashbackCapPeriodOverrides(args.db, args.userId),
  ]);

  const scopedRules =
    args.accountFilterId != null && args.accountFilterId !== ''
      ? rules.filter((r) => r.accountId === args.accountFilterId)
      : rules;

  const empty: CashbackCapApplyResult = {
    netTotalMinor: args.report.totalCashbackMinor,
    uncappedMinor: args.report.totalCashbackMinor,
    buckets: [],
  };
  if (scopedRules.length === 0) {
    return { capResult: empty, adjustedReport: args.report };
  }

  const coverage = capCoverageSpan({
    rules: scopedRules,
    rangeStartIso: args.windowStartIso,
    rangeEndIso: args.windowEndIso,
    accountBillingDays: args.accountBillingDays,
    fyStartMonth: args.fyStartMonth,
  });

  let sourceLines = args.lines;
  if (
    coverage.startIso < args.windowStartIso ||
    coverage.endIso > args.windowEndIso
  ) {
    sourceLines = await listAnalysisLines(
      args.db,
      args.userId,
      coverage.startIso,
      coverage.endIso,
    );
  }

  const capLines = cashbackCapLinesFromAnalysis(
    filterLinesForCashbackCapReport(sourceLines, {
      accountFilterId: args.accountFilterId,
      hideArchivedAccounts: args.hideArchivedAccounts,
      flow: args.flow,
    }),
  );
  const capResult = applyCashbackCaps({
    lines: capLines,
    rules: scopedRules,
    overrides,
    accountBillingDays: args.accountBillingDays,
    fyStartMonth: args.fyStartMonth,
    windowStartIso: args.windowStartIso,
    windowEndIso: args.windowEndIso,
  });

  return {
    capResult,
    adjustedReport: {
      ...args.report,
      totalCashbackMinor: capResult.netTotalMinor,
    },
  };
}
