/**
 * Shared stack header title for drill-down screens.
 * Callers may still pass a hop list for context, but only the **current**
 * (last non-empty) segment is shown — full breadcrumbs do not fit the bar.
 */

import { StyleSheet, Text, View } from 'react-native';

import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

/** @deprecated Path separators are no longer shown; kept for call-site imports. */
export const STACK_PATH_SEPARATOR = ' › ';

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
      <Text style={styles.label} numberOfLines={1} ellipsizeMode="tail">
        {current.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
    flexShrink: 1,
    minWidth: 0,
  },
});
