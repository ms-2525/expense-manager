/**
 * Notes field grow height from the TextInput's own contentSize.
 * Android includes padding in that number — use it as the view height.
 * iOS reports text-only — add vertical pad. Do not also measure a mirror Text
 * (two height sources stutter and break caret placement).
 */

import { space } from '@/ui/theme/tokens';

export const REMARKS_LINE_HEIGHT = 22;
export const REMARKS_INPUT_PAD_V = space[12];
export const REMARKS_ONE_LINE_WELL_HEIGHT = space[52];
export const REMARKS_DEFAULT_MAX_LINES = 8;

/** Empty / whitespace-only notes with no line break stay on the one-line floor. */
export function remarksIsBlankFloor(text: string): boolean {
  return !text.includes('\n') && text.trim().length === 0;
}

export function remarksMaxInputHeight(
  maxLines = REMARKS_DEFAULT_MAX_LINES,
): number {
  return (
    REMARKS_LINE_HEIGHT * Math.max(1, maxLines) + 2 * REMARKS_INPUT_PAD_V
  );
}

/**
 * @param contentSizeHeight native `onContentSizeChange` height
 * @param contentSizeIncludesPadding Android true (compound pad already in the number)
 */
export function remarksGrowHeight(
  contentSizeHeight: number,
  text: string,
  options?: {
    contentSizeIncludesPadding?: boolean;
    maxLines?: number;
  },
): number {
  const maxHeight = remarksMaxInputHeight(options?.maxLines);
  if (remarksIsBlankFloor(text)) return REMARKS_ONE_LINE_WELL_HEIGHT;
  if (!Number.isFinite(contentSizeHeight) || contentSizeHeight <= 0) {
    return REMARKS_ONE_LINE_WELL_HEIGHT;
  }
  const height = options?.contentSizeIncludesPadding
    ? contentSizeHeight
    : contentSizeHeight + 2 * REMARKS_INPUT_PAD_V;
  return Math.min(
    maxHeight,
    Math.max(REMARKS_ONE_LINE_WELL_HEIGHT, Math.ceil(height)),
  );
}
