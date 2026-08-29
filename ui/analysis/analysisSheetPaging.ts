/**
 * Analysis transaction-sheet paging — category / calendar / matrix drills.
 * Parents pass the **full** sorted list; the sheet shows a window + Load next.
 * Do not pre-slice at 40 (that hid matches with no count).
 */

export const ANALYSIS_SHEET_PAGE_SIZE = 40;

export function analysisSheetVisibleLimit(
  total: number,
  requestedLimit: number,
  pageSize: number = ANALYSIS_SHEET_PAGE_SIZE,
): number {
  if (total <= 0) return 0;
  const requested = Number.isFinite(requestedLimit) ? requestedLimit : pageSize;
  return Math.min(total, Math.max(pageSize, requested));
}

export function analysisSheetHasMore(visible: number, total: number): boolean {
  return visible < total;
}

/** Empty list → no caption. Complete list → “N transactions”. Partial → “Showing A of B”. */
export function analysisSheetCountLabel(visible: number, total: number): string {
  if (total <= 0) return '';
  if (visible >= total) {
    return total === 1 ? '1 transaction' : `${total} transactions`;
  }
  return `Showing ${visible} of ${total}`;
}

export function analysisSheetNextLimit(
  currentVisible: number,
  total: number,
  pageSize: number = ANALYSIS_SHEET_PAGE_SIZE,
): number {
  if (total <= 0) return 0;
  const current = Number.isFinite(currentVisible) ? currentVisible : 0;
  return Math.min(total, Math.max(0, current) + pageSize);
}

export type AnalysisSheetLineGroup<T> = {
  key: string;
  title: string;
  transactions: readonly T[];
  totalMinor?: number;
};

/** Keep group order; take the first `limit` rows across groups. */
export function analysisSheetSliceLineGroups<T>(
  groups: readonly AnalysisSheetLineGroup<T>[],
  limit: number,
): AnalysisSheetLineGroup<T>[] {
  let left = Math.max(0, limit);
  const out: AnalysisSheetLineGroup<T>[] = [];
  for (const group of groups) {
    if (left <= 0) break;
    const take = group.transactions.slice(0, left);
    if (take.length === 0) continue;
    out.push({
      key: group.key,
      title: group.title,
      transactions: take,
      totalMinor: group.totalMinor,
    });
    left -= take.length;
  }
  return out;
}
