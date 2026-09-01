/**
 * Snapshot of a transaction list so Back from a tapped row can reopen
 * the same window (popup Load next + scroll, or a full-page list).
 */

import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetVisibleLimit,
} from '@/ui/analysis/analysisSheetPaging';

export type AnalysisSheetTxnRestore = {
  scrollY: number;
  visibleLimit: number;
};

/**
 * Full-page lists have no Load-next window. A high limit makes
 * {@link analysisSheetRestoreIsReady} wait until content is tall enough
 * (spinner / last-paint swap) instead of clamping to 0 and dropping the
 * snapshot.
 */
const FULL_PAGE_RESTORE_LIMIT = Number.MAX_SAFE_INTEGER;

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

/** Search / Global / ledger / Cashback amount — no pager. */
export function captureListScrollRestore(
  scrollY: number,
): AnalysisSheetTxnRestore {
  return captureAnalysisSheetTxnRestore(scrollY, FULL_PAGE_RESTORE_LIMIT);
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

/**
 * `pending` = content is still shorter than the saved Y and more rows may
 * still mount (Load next, or a full-page list that was swapped for a spinner).
 * `cleared` = nothing to restore. `ready` = scroll now (RN clamps if shorter).
 */
export function analysisSheetRestoreIsReady(
  restore: AnalysisSheetTxnRestore | null,
  contentHeight?: number,
  visibleLimit = 0,
): 'none' | 'cleared' | 'pending' | 'ready' {
  if (restore == null) return 'none';
  const y = restore.scrollY;
  if (y <= 0) return 'cleared';
  if (
    contentHeight != null &&
    contentHeight < y + 1 &&
    visibleLimit < restore.visibleLimit
  ) {
    return 'pending';
  }
  return 'ready';
}
