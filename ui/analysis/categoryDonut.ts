/**
 * Pure donut model for the All-categories screen: top categories by amount
 * (one per palette colour) then a single Others slice. Colours are token-derived;
 * the list reuses `colorByCategoryId` for its legend dots so ring and table agree.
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
