/**
 * Pure model for the Categories report **Category trend** line chart.
 * One point per window period (same order as the matrix columns, newest first);
 * the SVG primitives come from `react-native-svg` (same library as the donut).
 *
 * Amounts are the matrix column totals for the rows on screen — the selected
 * category when the Category chip filters the table, otherwise all categories.
 */

import type { AnalysisPeriod } from '@/domain/analysis';

import { ANALYSIS_MATRIX_COL_MIN_W } from './analysisMatrixChrome';

/** Same per-period width scale as the matrix columns. */
export const CATEGORY_TREND_MIN_CELL_W = ANALYSIS_MATRIX_COL_MIN_W;

export type CategoryTrendPoint = {
  /** Stable key — the period's inclusive start ISO. */
  key: string;
  label: string;
  amountMinor: number;
};

/** Zip the table's per-period amounts with the shared window periods. */
export function categoryTrendPoints(
  periods: readonly AnalysisPeriod[],
  amounts: readonly number[],
): CategoryTrendPoint[] {
  return periods.map((period, i) => ({
    key: period.startIso,
    label: period.label,
    amountMinor: amounts[i] ?? 0,
  }));
}

export type CategoryTrendDot = {
  key: string;
  x: number;
  y: number;
};

/**
 * Plot width: fills the viewport when the window fits; otherwise one
 * matrix-width cell per period, so a long window scrolls horizontally
 * instead of squeezing the point labels. 0 = not measured yet.
 */
export function categoryTrendContentWidth(
  viewportWidth: number,
  periodCount: number,
  minCellWidth: number = CATEGORY_TREND_MIN_CELL_W,
): number {
  if (viewportWidth <= 0) return 0;
  if (periodCount <= 0) return viewportWidth;
  return Math.max(viewportWidth, periodCount * minCellWidth);
}

export type CategoryTrendGeometry = {
  dots: CategoryTrendDot[];
  /** SVG path `d` — empty when there is no line to draw (0 or 1 point). */
  linePath: string;
  /** Y of the zero baseline, only when the range crosses zero; else null. */
  zeroY: number | null;
};

/**
 * Screen-space dots + polyline. Points sit in equal cells (centres align with
 * the label row below); a flat series sits centred, or on the bottom line at 0.
 */
export function categoryTrendGeometry(
  points: readonly CategoryTrendPoint[],
  width: number,
  height: number,
  padY = 12,
): CategoryTrendGeometry {
  if (points.length === 0 || width <= 0 || height <= 0) {
    return { dots: [], linePath: '', zeroY: null };
  }

  const amounts = points.map((p) => p.amountMinor);
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  const plotH = Math.max(1, height - padY * 2);
  const yFor = (amount: number): number => {
    if (max === min) {
      return max === 0 ? height - padY : padY + plotH / 2;
    }
    return padY + ((max - amount) / (max - min)) * plotH;
  };

  const cell = width / points.length;
  const dots = points.map((point, i) => ({
    key: point.key,
    x: cell * (i + 0.5),
    y: yFor(point.amountMinor),
  }));
  const linePath =
    dots.length > 1
      ? dots
          .map((dot, i) => `${i === 0 ? 'M' : 'L'}${dot.x} ${dot.y}`)
          .join(' ')
      : '';

  return {
    dots,
    linePath,
    zeroY: min < 0 && max > 0 ? yFor(0) : null,
  };
}
