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

export type CategoryTrendYTick = {
  amountMinor: number;
  y: number;
  /** Axis label — thousands as `2k` / `100k` (no rupee, no L/Cr). */
  label: string;
};

export type CategoryTrendGeometry = {
  dots: CategoryTrendDot[];
  /** SVG path `d` — empty when there is no line to draw (0 or 1 point). */
  linePath: string;
  /** Y of the zero baseline, only when the range crosses zero; else null. */
  zeroY: number | null;
  yTicks: CategoryTrendYTick[];
  /** Bottom X-axis y — the plot min. */
  xAxisY: number;
};

export type CategoryTrendAxisScale = {
  minMinor: number;
  maxMinor: number;
  ticksMinor: number[];
};

/**
 * Compact Y-axis amount: `0`, `500`, `2k`, `100k`, `-2k`.
 * Thousands only (not L/Cr) so 1 lakh is `100k`. Charts only — never ledger.
 */
export function formatCategoryTrendAxisAmount(minor: number): string {
  if (!Number.isFinite(minor) || minor === 0) return '0';
  const sign = minor < 0 ? '-' : '';
  const rupees = Math.abs(minor) / 100;
  if (rupees < 1000) {
    const rounded = Math.round(rupees);
    if (Math.abs(rupees - rounded) < 1e-6) {
      return `${sign}${rounded}`;
    }
    return `${sign}${rupees.toFixed(1).replace(/\.0$/, '')}`;
  }
  const thousands = rupees / 1000;
  const roundedTenth = Math.round(thousands * 10) / 10;
  if (Math.abs(roundedTenth - Math.round(roundedTenth)) < 1e-6) {
    return `${sign}${Math.round(roundedTenth)}k`;
  }
  return `${sign}${roundedTenth.toFixed(1)}k`;
}

function niceNumber(range: number, round: boolean): number {
  if (!(range > 0) || !Number.isFinite(range)) return 1;
  const exp = Math.floor(Math.log10(range));
  const frac = range / 10 ** exp;
  let nice: number;
  if (round) {
    if (frac < 1.5) nice = 1;
    else if (frac < 3) nice = 2;
    else if (frac < 7) nice = 5;
    else nice = 10;
  } else if (frac <= 1) nice = 1;
  else if (frac <= 2) nice = 2;
  else if (frac <= 5) nice = 5;
  else nice = 10;
  return nice * 10 ** exp;
}

const AXIS_TICK_TARGET = 4;
const THOUSAND_RUPEES = 1000;

/**
 * Nice Y-axis range that frames the data. Steps snap to thousands of rupees
 * once any end is ≥ ₹1,000 so labels read `2k` / `100k`.
 */
export function categoryTrendAxisScale(
  minMinor: number,
  maxMinor: number,
  targetTickCount = AXIS_TICK_TARGET,
): CategoryTrendAxisScale {
  const loData = Math.min(minMinor, maxMinor);
  const hiData = Math.max(minMinor, maxMinor);
  if (!Number.isFinite(loData) || !Number.isFinite(hiData)) {
    return { minMinor: 0, maxMinor: 0, ticksMinor: [0] };
  }
  if (loData === hiData) {
    if (loData === 0) {
      return { minMinor: 0, maxMinor: 0, ticksMinor: [0] };
    }
    return loData > 0
      ? categoryTrendAxisScale(0, loData, targetTickCount)
      : categoryTrendAxisScale(loData, 0, targetTickCount);
  }

  const loR = loData / 100;
  const hiR = hiData / 100;
  const spanR = hiR - loR;
  let stepR = niceNumber(spanR / Math.max(1, targetTickCount - 1), true);
  if (Math.abs(hiR) >= THOUSAND_RUPEES || Math.abs(loR) >= THOUSAND_RUPEES) {
    stepR = Math.max(stepR, THOUSAND_RUPEES);
  } else if (spanR >= 1) {
    stepR = Math.max(stepR, 1);
  }

  const niceLoR = Math.floor(loR / stepR) * stepR;
  const niceHiR = Math.ceil(hiR / stepR) * stepR;
  const steps = Math.round((niceHiR - niceLoR) / stepR);
  const ticksMinor: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    ticksMinor.push(Math.round((niceLoR + i * stepR) * 100));
  }
  return {
    minMinor: ticksMinor[0] ?? 0,
    maxMinor: ticksMinor[ticksMinor.length - 1] ?? 0,
    ticksMinor,
  };
}

const EMPTY_GEOMETRY: CategoryTrendGeometry = {
  dots: [],
  linePath: '',
  zeroY: null,
  yTicks: [],
  xAxisY: 0,
};

/**
 * Screen-space dots + polyline + Y ticks. Points sit in equal cells (centres
 * align with the label row below). A flat zero series sits on the X-axis; a
 * flat non-zero series is framed from 0 so the axis has a range.
 */
export function categoryTrendGeometry(
  points: readonly CategoryTrendPoint[],
  width: number,
  height: number,
  padY = 12,
): CategoryTrendGeometry {
  if (points.length === 0 || width <= 0 || height <= 0) {
    return EMPTY_GEOMETRY;
  }

  const amounts = points.map((p) => p.amountMinor);
  const scale = categoryTrendAxisScale(
    Math.min(...amounts),
    Math.max(...amounts),
  );
  const plotH = Math.max(1, height - padY * 2);
  const yFor = (amount: number): number => {
    if (scale.maxMinor === scale.minMinor) {
      return height - padY;
    }
    return (
      padY +
      ((scale.maxMinor - amount) / (scale.maxMinor - scale.minMinor)) * plotH
    );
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
  const yTicks = scale.ticksMinor.map((amountMinor) => ({
    amountMinor,
    y: yFor(amountMinor),
    label: formatCategoryTrendAxisAmount(amountMinor),
  }));
  const xAxisY = yFor(scale.minMinor);

  return {
    dots,
    linePath,
    zeroY:
      scale.minMinor < 0 && scale.maxMinor > 0 ? yFor(0) : null,
    yTicks,
    xAxisY,
  };
}
