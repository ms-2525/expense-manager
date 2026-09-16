/**
 * Pure donut model for the All-categories screen: top categories by amount
 * (one per palette colour) then a single Others slice. Colours are token-derived;
 * the list reuses `colorByCategoryId` for its legend dots so ring and table agree.
 * Outside % callouts, polar layout, and finger-spin math live here so the SVG
 * component only paints.
 */

import type { HubCategoryRow } from '@/domain/analysis';
import { colors } from '@/ui/theme/tokens';

/** Stable key for the grouped tail slice (never a real category id). */
export const CATEGORY_DONUT_OTHERS_KEY = '__others__';

/** Slice palette — token-derived, ordered so neighbours contrast. */
export const CATEGORY_DONUT_SLICE_COLORS = [
  colors.primaryInk,
  colors.accentGreen,
  colors.accentOrange,
  colors.accentPink,
  colors.accentPurple,
  colors.accentRed,
  colors.btnWarningLabel,
  colors.budgetOverPinkLight,
] as const;

export const CATEGORY_DONUT_OTHERS_COLOR = colors.textMuted;

/** How many categories keep their own slice before the rest are grouped. */
export const CATEGORY_DONUT_TOP = CATEGORY_DONUT_SLICE_COLORS.length;

/** Hide outside % labels for slices smaller than this share (0.05 = 5%). */
export const CATEGORY_DONUT_LABEL_MIN_FRACTION = 0.05;

/**
 * Pixel layout for the All-categories Category share chart.
 * Ring size matches the original donut; labelPad leaves room for outside %.
 */
export const CATEGORY_DONUT_CHART = {
  ringSize: 188,
  stroke: 26,
  labelPad: 64,
  leader: 14,
  elbow: 10,
  textGap: 4,
  arrow: 6,
} as const;

export type CategoryDonutChart = typeof CATEGORY_DONUT_CHART;

export type CategoryDonutChartMetrics = CategoryDonutChart & {
  ringRadius: number;
  rimRadius: number;
  holeRadius: number;
  canvas: number;
  center: number;
  circumference: number;
};

export function categoryDonutChartMetrics(
  chart: CategoryDonutChart = CATEGORY_DONUT_CHART,
): CategoryDonutChartMetrics {
  const ringRadius = (chart.ringSize - chart.stroke) / 2;
  const canvas = chart.ringSize + chart.labelPad * 2;
  return {
    ...chart,
    ringRadius,
    rimRadius: ringRadius + chart.stroke / 2,
    holeRadius: ringRadius - chart.stroke / 2,
    canvas,
    center: canvas / 2,
    circumference: 2 * Math.PI * ringRadius,
  };
}

export type CategoryDonutSlice = {
  /** `categoryId`, or `CATEGORY_DONUT_OTHERS_KEY`. */
  key: string;
  label: string;
  /** Magnitude (always ≥ 0) — slice size. */
  amountMinor: number;
  /** Share of the chart total, 0…1. */
  fraction: number;
  color: string;
  /** Source row for tap-through; null for the Others group. */
  category: HubCategoryRow | null;
};

export type CategoryDonutModel = {
  slices: CategoryDonutSlice[];
  /** Signed sum, same polarity as the list amounts. */
  totalMinor: number;
  /** Legend dot colour for every category in the list. */
  colorByCategoryId: ReadonlyMap<string, string>;
  /** How many categories were folded into Others (0 = none). */
  groupedCount: number;
};

export function buildCategoryDonut(
  categories: readonly HubCategoryRow[],
  topCount: number = CATEGORY_DONUT_TOP,
): CategoryDonutModel {
  const colorByCategoryId = new Map<string, string>();
  const totalMinor = categories.reduce(
    (sum, category) => sum + category.amountMinor,
    0,
  );
  const magnitudes = categories.map((category) => ({
    category,
    magnitude: Math.abs(category.amountMinor),
  }));
  const totalMagnitude = magnitudes.reduce(
    (sum, row) => sum + row.magnitude,
    0,
  );
  if (totalMagnitude <= 0) {
    return { slices: [], totalMinor, colorByCategoryId, groupedCount: 0 };
  }

  const headSize = Math.max(
    0,
    Math.min(topCount, CATEGORY_DONUT_SLICE_COLORS.length),
  );
  const head = magnitudes.slice(0, headSize);
  const tail = magnitudes.slice(headSize);

  head.forEach((row, index) => {
    colorByCategoryId.set(
      row.category.categoryId,
      CATEGORY_DONUT_SLICE_COLORS[index],
    );
  });
  tail.forEach((row) => {
    colorByCategoryId.set(row.category.categoryId, CATEGORY_DONUT_OTHERS_COLOR);
  });

  const slices: CategoryDonutSlice[] = head.map((row, index) => ({
    key: row.category.categoryId,
    label: row.category.categoryName,
    amountMinor: row.magnitude,
    fraction: row.magnitude / totalMagnitude,
    color: CATEGORY_DONUT_SLICE_COLORS[index],
    category: row.category,
  }));

  if (tail.length > 0) {
    const othersMagnitude = tail.reduce((sum, row) => sum + row.magnitude, 0);
    if (othersMagnitude > 0) {
      slices.push({
        key: CATEGORY_DONUT_OTHERS_KEY,
        label: 'Others',
        amountMinor: othersMagnitude,
        fraction: othersMagnitude / totalMagnitude,
        color: CATEGORY_DONUT_OTHERS_COLOR,
        category: null,
      });
    }
  }

  return {
    slices,
    totalMinor,
    colorByCategoryId,
    groupedCount: tail.length,
  };
}

export type CategoryDonutSegment = {
  slice: CategoryDonutSlice;
  /** SVG strokeDasharray — visible arc length, then the rest of the ring. */
  dashArray: [number, number];
  /** SVG strokeDashoffset — where this slice starts, growing clockwise. */
  dashOffset: number;
};

/** Fractions → ring segments. The last slice closes rounding drift exactly. */
export function donutSegments(
  slices: readonly CategoryDonutSlice[],
  circumference: number,
): CategoryDonutSegment[] {
  let start = 0;
  return slices.map((slice, index) => {
    const length =
      index === slices.length - 1
        ? Math.max(0, circumference - start)
        : slice.fraction * circumference;
    const segment: CategoryDonutSegment = {
      slice,
      dashArray: [length, circumference - length],
      dashOffset: start === 0 ? 0 : -start,
    };
    start += length;
    return segment;
  });
}

export function formatDonutPercent(fraction: number): string {
  if (!Number.isFinite(fraction) || fraction <= 0) return '0%';
  return `${Math.round(fraction * 100)}%`;
}

export function donutCalloutShown(
  fraction: number,
  minFraction: number = CATEGORY_DONUT_LABEL_MIN_FRACTION,
): boolean {
  return Number.isFinite(fraction) && fraction >= minFraction;
}

export type DonutSliceArc = {
  key: string;
  color: string;
  fraction: number;
  /** Clockwise radians from 12 o'clock, before user rotation. */
  startAngle: number;
  midAngle: number;
  endAngle: number;
};

/** Slice angles. The last slice closes rounding drift the same way as the ring. */
export function donutSliceArcs(
  slices: readonly CategoryDonutSlice[],
): DonutSliceArc[] {
  let start = 0;
  return slices.map((slice, index) => {
    const length =
      index === slices.length - 1
        ? Math.max(0, 1 - start)
        : slice.fraction;
    const startAngle = start * 2 * Math.PI;
    const endAngle = (start + length) * 2 * Math.PI;
    const arc: DonutSliceArc = {
      key: slice.key,
      color: slice.color,
      fraction: slice.fraction,
      startAngle,
      midAngle: (startAngle + endAngle) / 2,
      endAngle,
    };
    start += length;
    return arc;
  });
}

/** Screen point for a clock angle (0 = 12 o'clock, clockwise, y down). */
export function donutPolar(
  cx: number,
  cy: number,
  radius: number,
  clockAngle: number,
): { x: number; y: number } {
  return {
    x: cx + radius * Math.sin(clockAngle),
    y: cy - radius * Math.cos(clockAngle),
  };
}

export function shortestAngleDelta(from: number, to: number): number {
  let delta = to - from;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  return delta;
}

/**
 * Finger angle in atan2 screen space (0 = 3 o'clock).
 * `null` when the touch is inside the dead zone (chart hole).
 */
export function donutFingerAngle(
  x: number,
  y: number,
  cx: number,
  cy: number,
  deadzone: number,
): number | null {
  const dx = x - cx;
  const dy = y - cy;
  if (dx * dx + dy * dy < deadzone * deadzone) return null;
  return Math.atan2(dy, dx);
}

export function donutRotationAfterDrag(
  startFingerAngle: number,
  currentFingerAngle: number,
  startRotation: number,
): number {
  return (
    startRotation + shortestAngleDelta(startFingerAngle, currentFingerAngle)
  );
}

export type DonutCallout = {
  key: string;
  color: string;
  text: string;
  midAngle: number;
  innerX: number;
  innerY: number;
  radialX: number;
  radialY: number;
  elbowX: number;
  elbowY: number;
  textX: number;
  textY: number;
  textAnchor: 'start' | 'end';
  leaderPath: string;
  arrowPath: string;
};

function donutLeaderPath(
  innerX: number,
  innerY: number,
  radialX: number,
  radialY: number,
  elbowX: number,
  elbowY: number,
): string {
  return `M ${innerX} ${innerY} L ${radialX} ${radialY} L ${elbowX} ${elbowY}`;
}

function donutArrowPath(
  innerX: number,
  innerY: number,
  clockAngle: number,
  size: number,
): string {
  const outX = Math.sin(clockAngle);
  const outY = -Math.cos(clockAngle);
  const perpX = -outY;
  const perpY = outX;
  const backX = innerX + outX * size;
  const backY = innerY + outY * size;
  const half = size * 0.55;
  const w1x = backX + perpX * half;
  const w1y = backY + perpY * half;
  const w2x = backX - perpX * half;
  const w2y = backY - perpY * half;
  return `M ${innerX} ${innerY} L ${w1x} ${w1y} L ${w2x} ${w2y} Z`;
}

/** Outside % labels + leader/arrow for slices at/above the min share. */
export function donutCallouts(
  slices: readonly CategoryDonutSlice[],
  rotation: number,
  chart: CategoryDonutChart = CATEGORY_DONUT_CHART,
  minFraction: number = CATEGORY_DONUT_LABEL_MIN_FRACTION,
): DonutCallout[] {
  const metrics = categoryDonutChartMetrics(chart);
  const { center, rimRadius, leader, elbow, textGap, arrow } = metrics;
  return donutSliceArcs(slices).flatMap((arc) => {
    if (!donutCalloutShown(arc.fraction, minFraction)) return [];
    const midAngle = arc.midAngle + rotation;
    const inner = donutPolar(center, center, rimRadius, midAngle);
    const radial = donutPolar(center, center, rimRadius + leader, midAngle);
    const elbowDir = Math.sin(midAngle) >= 0 ? 1 : -1;
    const elbowX = radial.x + elbowDir * elbow;
    const elbowY = radial.y;
    return [
      {
        key: arc.key,
        color: arc.color,
        text: formatDonutPercent(arc.fraction),
        midAngle,
        innerX: inner.x,
        innerY: inner.y,
        radialX: radial.x,
        radialY: radial.y,
        elbowX,
        elbowY,
        textX: elbowX + elbowDir * textGap,
        textY: elbowY,
        textAnchor: elbowDir > 0 ? 'start' : 'end',
        leaderPath: donutLeaderPath(
          inner.x,
          inner.y,
          radial.x,
          radial.y,
          elbowX,
          elbowY,
        ),
        arrowPath: donutArrowPath(inner.x, inner.y, midAngle, arrow),
      },
    ];
  });
}
