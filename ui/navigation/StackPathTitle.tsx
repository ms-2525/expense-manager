/**
 * Shared stack header path (breadcrumb) for drill-down screens.
 * First segment stays fixed; the last segment truncates when space runs out.
 * Optional emoji on any segment (accounts, categories, etc.).
 */

import { StyleSheet, Text, View } from 'react-native';

import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

/** Visible path hop separator (header + a11y string). */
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

/** Plain-text path for `title` / a11y (no emoji). */
export function formatStackPathTitle(segments: StackPathSegment[]): string {
  return segments
    .map((s) => s.label.trim())
    .filter(Boolean)
    .join(STACK_PATH_SEPARATOR);
}

/**
 * Native-stack `headerTitle` body: `Root › … › Last` with last segment ellipsis.
 */
export function StackPathTitle({
  segments,
}: {
  segments: StackPathSegment[];
}) {
  const items = segments.filter((s) => s.label.trim().length > 0);
  if (items.length === 0) return null;

  return (
    <View
      style={styles.row}
      accessibilityRole="header"
      accessibilityLabel={formatStackPathTitle(items)}
    >
      {items.map((seg, index) => {
        const isLast = index === items.length - 1;
        const emoji = seg.emoji?.trim() || null;
        return (
          <View
            key={`${index}:${seg.label}`}
            style={[styles.segment, isLast && styles.segmentLast]}
          >
            {index > 0 ? (
              <Text style={styles.separator} accessibilityElementsHidden>
                {STACK_PATH_SEPARATOR}
              </Text>
            ) : null}
            {emoji ? (
              <Text style={styles.emoji} accessibilityElementsHidden>
                {emoji}
              </Text>
            ) : null}
            <Text
              style={[styles.label, isLast && styles.labelLast]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {seg.label}
            </Text>
          </View>
        );
      })}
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
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  /** Only the last hop shrinks / truncates (folder path UX). */
  segmentLast: {
    flexShrink: 1,
    minWidth: 0,
  },
  separator: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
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
    flexShrink: 0,
  },
  labelLast: {
    flexShrink: 1,
  },
});
