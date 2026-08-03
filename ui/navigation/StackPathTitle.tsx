/**
 * Shared stack header title for drill-down screens.
 * Callers may still pass a hop list for context, but only the **current**
 * (last non-empty) segment is shown — full breadcrumbs do not fit the bar.
 *
 * Long labels (e.g. statement “01 Jan 2025 to 31 Jan 2025”) shrink to fit
 * via `adjustsFontSizeToFit` instead of truncating with “…”.
 */

import { StyleSheet, Text, View } from 'react-native';

import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

/** @deprecated Path separators are no longer shown; kept for call-site imports. */
export const STACK_PATH_SEPARATOR = ' › ';

/**
 * How small a header title may shrink before ellipsis kicks in.
 * Matches other single-line shrink patterns (ledger / money wells).
 */
export const STACK_HEADER_TITLE_MIN_SCALE = 0.6;

export type StackPathSegment = {
  label: string;
  /** Leading emoji when the segment has an icon (accounts, masters). */
  emoji?: string | null;
};

/** Account hop for path titles — single place for name + emoji resolution. */
export function accountPathSegment(account: {
  name: string;
  icon?: string | null;
  type?: string | null;
}): StackPathSegment {
  return {
    label: account.name,
    emoji: resolveAccountEmoji(account.icon, account.type),
  };
}

/** Last non-empty hop — the screen currently on top of the stack. */
export function currentStackPathSegment(
  segments: StackPathSegment[],
): StackPathSegment | null {
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const label = segments[i]!.label.trim();
    if (label) {
      return {
        label,
        emoji: segments[i]!.emoji ?? null,
      };
    }
  }
  return null;
}

/** Plain-text title for `title` / a11y (current screen only). */
export function formatStackPathTitle(segments: StackPathSegment[]): string {
  return currentStackPathSegment(segments)?.label ?? '';
}

/**
 * Default native-stack `headerTitle` for string titles from screen options.
 * Width fills the title container so shrink-to-fit has a real bound.
 */
export function StackHeaderTitle({ children }: { children: string }) {
  return (
    <Text
      style={styles.plainTitle}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={STACK_HEADER_TITLE_MIN_SCALE}
      ellipsizeMode="tail"
    >
      {children}
    </Text>
  );
}

/**
 * Native-stack `headerTitle` body: current screen label (+ optional emoji).
 */
export function StackPathTitle({
  segments,
}: {
  segments: StackPathSegment[];
}) {
  const current = currentStackPathSegment(segments);
  if (!current) return null;

  const emoji = current.emoji?.trim() || null;

  return (
    <View
      style={styles.row}
      accessibilityRole="header"
      accessibilityLabel={current.label}
    >
      {emoji ? (
        <Text style={styles.emoji} accessibilityElementsHidden>
          {emoji}
        </Text>
      ) : null}
      <Text
        style={styles.label}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={STACK_HEADER_TITLE_MIN_SCALE}
        ellipsizeMode="tail"
      >
        {current.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    // Fill title container so the label has a bounded width to shrink into.
    width: '100%',
    minWidth: 0,
    flexShrink: 1,
  },
  emoji: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.xl + 2,
    marginRight: space[4],
    flexShrink: 0,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
  plainTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    width: '100%',
  },
});
