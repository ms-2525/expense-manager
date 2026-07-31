/**
 * Pure overflow-pill layout math — no React Native UI imports.
 * Used by OverflowPillRow and unit tests without pulling in Reanimated.
 */

import { space } from '@/ui/theme/tokens';

export const PILL_H_PAD = space[14] * 2;
export const PILL_GAP = space[8];
const ELLIPSIS_MIN = 44;
/** Approximate average glyph width for Manrope medium at ~13px. */
const CHAR_PX = 7.5;

export function estimatePillWidth(label: string): number {
  return Math.ceil(label.length * CHAR_PX) + PILL_H_PAD + 4;
}

export type ComputeVisibleCountOptions = {
  /** Width already taken (e.g. None pill + its trailing gap). */
  reservedLeading?: number;
  /** Hard cap on option pills (None / … not included). */
  maxVisible?: number;
};

/**
 * How many leading options fit in one row, reserving room for … when needed.
 * Prefers keeping the selected option visible when it would otherwise overflow.
 */
export function computeVisibleCount(
  labels: string[],
  containerWidth: number,
  selectedIndex: number | null,
  opts?: ComputeVisibleCountOptions,
): number {
  if (containerWidth <= 0 || labels.length === 0) return 0;

  const reservedLeading = opts?.reservedLeading ?? 0;
  const maxVisible = opts?.maxVisible;
  const available = Math.max(0, containerWidth - reservedLeading);

  const widths = labels.map(estimatePillWidth);
  const total =
    widths.reduce((a, b) => a + b, 0) + PILL_GAP * Math.max(0, labels.length - 1);

  let count: number;
  if (total <= available) {
    count = labels.length;
  } else {
    // Need … — leave room for it.
    let used = ELLIPSIS_MIN;
    count = 0;
    for (let i = 0; i < labels.length; i++) {
      const next = used + (count > 0 ? PILL_GAP : 0) + widths[i];
      if (next > available) break;
      used = next;
      count += 1;
    }
    // Ensure at least one option when possible.
    if (count === 0 && labels.length > 0) count = 1;
  }

  // If selection is past the visible set, swap last visible slot for selected.
  if (
    selectedIndex != null &&
    selectedIndex >= count &&
    selectedIndex < labels.length &&
    count > 0
  ) {
    // Caller reorders for display; we just report count.
  }

  count = Math.min(count, labels.length);
  if (maxVisible != null && maxVisible >= 0) {
    count = Math.min(count, maxVisible);
  }
  return count;
}
