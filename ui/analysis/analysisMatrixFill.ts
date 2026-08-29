/**
 * Stretch analysis matrix columns to fill leftover width.
 * Keep min widths (and horizontal scroll) when they already overflow.
 */

export function fillColumnWidths(
  available: number,
  mins: readonly number[],
): number[] {
  if (mins.length === 0) return [];
  const minSum = mins.reduce((sum, n) => sum + n, 0);
  if (available <= 0 || available <= minSum) return [...mins];
  const extra = available - minSum;
  const each = Math.floor(extra / mins.length);
  const remainder = extra - each * mins.length;
  return mins.map((min, i) => min + each + (i === mins.length - 1 ? remainder : 0));
}
