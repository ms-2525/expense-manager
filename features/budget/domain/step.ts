/**
 * Grain ‹ › bounds — same hide rule as Home period steppers.
 * A neighboring box exists when it still overlaps the saved cards' date span.
 * Offset 0 is current; never step into the future.
 */

import { budgetBoxOffsetForIso, buildBudgetBox } from './box';
import { budgetRangesOverlap, type BudgetDateRange } from './range';
import type { BudgetGrain } from './types';

export type BudgetStepperBounds = {
  minIso: string;
  maxIso: string;
};

/**
 * Inclusive span of saved cards, capped at today (no empty future).
 * No cards → today only, matching empty Home books.
 */
export function budgetStepperBounds(
  ranges: readonly BudgetDateRange[],
  todayIso: string,
): BudgetStepperBounds {
  if (ranges.length === 0) {
    return { minIso: todayIso, maxIso: todayIso };
  }

  let minIso = ranges[0]!.startIso;
  let maxData: string | null = null;
  let open = false;
  for (const range of ranges) {
    if (range.startIso < minIso) minIso = range.startIso;
    if (range.endIso == null) open = true;
    else if (maxData == null || range.endIso > maxData) maxData = range.endIso;
  }

  const rawMax = open ? todayIso : (maxData ?? todayIso);
  const maxIso = rawMax > todayIso ? todayIso : rawMax;
  if (maxIso < minIso) {
    return { minIso: todayIso, maxIso: todayIso };
  }
  return { minIso, maxIso };
}

export function budgetBoxOverlapsStepperBounds(
  box: { startIso: string; endIso: string },
  bounds: BudgetStepperBounds,
): boolean {
  return budgetRangesOverlap(
    box.startIso,
    box.endIso,
    bounds.minIso,
    bounds.maxIso,
  );
}

/**
 * Snap a grain offset onto a box that still overlaps the cards' span.
 * Future offsets stay 0.
 */
export function clampBudgetGrainOffset(args: {
  grain: BudgetGrain;
  fyStartMonth: number;
  offset: number;
  bounds: BudgetStepperBounds;
  now?: Date;
}): number {
  const raw = Number.isFinite(args.offset) ? Math.floor(args.offset) : 0;
  const offset = raw < 0 ? 0 : raw;
  const box = buildBudgetBox(
    args.grain,
    args.fyStartMonth,
    offset,
    args.now,
  );
  if (budgetBoxOverlapsStepperBounds(box, args.bounds)) return offset;

  const anchorIso =
    box.startIso > args.bounds.maxIso
      ? args.bounds.maxIso
      : args.bounds.minIso;
  return Math.max(
    0,
    budgetBoxOffsetForIso(
      args.grain,
      args.fyStartMonth,
      anchorIso,
      args.now,
    ),
  );
}

/**
 * `direction` matches `stepGrain`: +1 older, −1 newer.
 */
export function budgetGrainCanStep(args: {
  grain: BudgetGrain;
  fyStartMonth: number;
  offset: number;
  direction: 1 | -1;
  bounds: BudgetStepperBounds;
  now?: Date;
}): boolean {
  const nextOffset = args.offset + args.direction;
  if (nextOffset < 0) return false;
  const next = buildBudgetBox(
    args.grain,
    args.fyStartMonth,
    nextOffset,
    args.now,
  );
  return budgetBoxOverlapsStepperBounds(next, args.bounds);
}
