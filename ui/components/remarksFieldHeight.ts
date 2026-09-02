/**
 * Remarks auto-grow height. Native `onContentSizeChange` on Android includes
 * paddingTop+paddingBottom (`ReactTextContentSizeWatcher`); adding that pad
 * again in JS makes an empty well two lines tall and leaves the extra line
 * outside the EditText layout (taps there dismiss the IME).
 *
 * Measure-layer layout is text-only (padding 0) — do not strip pad there.
 */

import { space } from '@/ui/theme/tokens';

/** One line of Manrope input text — matches field value density. */
export const REMARKS_LINE_HEIGHT = 22;
/** Vertical pad on the notes input — same token as `fieldStyles.valueInput`. */
export const REMARKS_INPUT_PAD_V = space[12];
/** One-line well height. Same floor as other form shells. */
export const REMARKS_ONE_LINE_WELL_HEIGHT = space[52];
export const REMARKS_DEFAULT_MAX_LINES = 8;

export function remarksMaxContentHeight(
  maxLines = REMARKS_DEFAULT_MAX_LINES,
): number {
  return REMARKS_LINE_HEIGHT * Math.max(1, maxLines);
}

/** Empty / whitespace-only notes with no line break stay on the one-line floor. */
export function remarksIsBlankFloor(text: string): boolean {
  return !text.includes('\n') && text.trim().length === 0;
}

export function remarksContentHeightFromNative(
  reported: number,
  text: string,
  options?: {
    includesVerticalPadding?: boolean;
    maxLines?: number;
  },
): number {
  const min = REMARKS_LINE_HEIGHT;
  const max = remarksMaxContentHeight(options?.maxLines);
  if (remarksIsBlankFloor(text)) return min;
  if (!Number.isFinite(reported) || reported <= 0) return min;
  const raw = options?.includesVerticalPadding
    ? reported - 2 * REMARKS_INPUT_PAD_V
    : reported;
  return Math.min(max, Math.max(min, Math.ceil(raw)));
}

export function remarksInputHeight(contentHeight: number): number {
  return Math.max(
    contentHeight + 2 * REMARKS_INPUT_PAD_V,
    REMARKS_ONE_LINE_WELL_HEIGHT,
  );
}
