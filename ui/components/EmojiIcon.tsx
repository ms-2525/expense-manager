import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { SYSTEM_OTHERS_ICON } from '@/domain/masters';
import { emojiGlyphTextStyle } from '@/ui/components/LeadingEmoji';
import { isLetterOrNumberIcon } from '@/ui/emoji/letterIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { colors, fontSize, radii, space } from '@/ui/theme/tokens';

/** Type defaults when the user has not set a custom emoji (by display name + legacy codes). */
export const DEFAULT_ACCOUNT_EMOJI: Record<string, string> = {
  Bank: '🏦',
  bank: '🏦',
  'Credit card': '💳',
  credit_card: '💳',
  Cash: '💵',
  cash: '💵',
  Wallet: '👛',
  wallet: '👛',
};

const FALLBACK_EMOJI = '💰';

/**
 * Resolve stored icon text to a display emoji.
 * Legacy Ionicons keys fall back to type default.
 */
export function resolveAccountEmoji(
  icon: string | null | undefined,
  type: string | null | undefined,
): string {
  const trimmed = icon?.trim() ?? '';
  if (!trimmed) {
    if (!type?.trim()) return FALLBACK_EMOJI;
    return DEFAULT_ACCOUNT_EMOJI[type] ?? FALLBACK_EMOJI;
  }
  // Old Ionicons name keys (e.g. card-outline) → type default
  if (/^[a-z0-9-]+$/i.test(trimmed) && trimmed.includes('-')) {
    if (!type?.trim()) return FALLBACK_EMOJI;
    return DEFAULT_ACCOUNT_EMOJI[type] ?? FALLBACK_EMOJI;
  }
  return trimmed;
}

/**
 * Name-field preview emoji for accounts: custom icon if set, else type default
 * when a type is selected. Null when nothing to show yet.
 */
export function resolveAccountNamePreviewEmoji(
  icon: string | null | undefined,
  type: string | null | undefined,
): string | null {
  if (icon?.trim()) {
    return resolveMasterEmoji(icon);
  }
  if (type?.trim()) {
    return resolveAccountEmoji(icon, type);
  }
  return null;
}

type EmojiIconProps = {
  emoji: string;
  /** Well footprint only — glyph is always `fontSize.emoji` (DRY). */
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
};

/** Well dimensions; glyph size is always `fontSize.emoji`. */
const WELL = {
  sm: space[40],
  md: space[44],
} as const;

/** Rounded well showing a single emoji (or letter monogram in a circle). */
export function EmojiIcon({ emoji, size = 'md', style }: EmojiIconProps) {
  const dim = WELL[size];
  const isSystemOthers = emoji === SYSTEM_OTHERS_ICON;
  const monogram = isLetterOrNumberIcon(emoji);
  return (
    <View
      style={[
        styles.well,
        monogram && styles.letterWell,
        { width: dim, height: dim, borderRadius: monogram ? dim / 2 : radii.sm },
        style,
      ]}
    >
      <Text
        style={[
          styles.emoji,
          monogram && styles.letterGlyph,
          isSystemOthers && styles.systemOthers,
        ]}
      >
        {emoji}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterWell: {
    backgroundColor: 'transparent',
    borderColor: colors.textMuted,
  },
  emoji: {
    ...emojiGlyphTextStyle,
    textAlign: 'center',
  },
  letterGlyph: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
    fontWeight: '700',
  },
  systemOthers: {
    color: colors.textMuted,
    fontWeight: '700',
  },
});
