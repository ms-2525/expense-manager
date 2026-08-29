/**
 * Snapshot of an Analysis/Cards/Budget transaction popup so Back from a
 * tapped row can reopen the same list window (Load next + scroll).
 */

import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetVisibleLimit,
} from '@/ui/analysis/analysisSheetPaging';

export type AnalysisSheetTxnRestore = {
  scrollY: number;
  visibleLimit: number;
};

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function captureAnalysisSheetTxnRestore(
  scrollY: number,
  visibleLimit: number,
): AnalysisSheetTxnRestore {
  return {
    scrollY: nonNegative(scrollY),
    visibleLimit: nonNegative(visibleLimit),
  };
}

/** Keep Load-next while a txn-Back restore is pending; otherwise one page. */
export function analysisSheetLimitAfterListChange(
  restore: AnalysisSheetTxnRestore | null,
  total: number,
  fallbackLimit: number = ANALYSIS_SHEET_PAGE_SIZE,
): number {
  const requested =
    restore != null ? restore.visibleLimit : fallbackLimit;
  return analysisSheetVisibleLimit(total, requested);
}

export function analysisSheetRestoreScrollY(
  restore: AnalysisSheetTxnRestore | null,
): number {
  return restore != null ? restore.scrollY : 0;
}
