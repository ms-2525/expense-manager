import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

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

/** Quick picks in the form (any emoji still allowed via free text). */
export const SUGGESTED_ACCOUNT_EMOJI = [
  '🏦',
  '💳',
  '💵',
  '👛',
  '🏠',
  '📱',
  '💼',
  '🪙',
  '🏧',
  '📈',
  '🛍️',
  '✈️',
] as const;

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

type EmojiIconProps = {
  emoji: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
};

/** Rounded well showing a single emoji (or short custom glyph). */
export function EmojiIcon({ emoji, size = 'md', style }: EmojiIconProps) {
  const dim = size === 'sm' ? space[36] : space[40];
  const font = size === 'sm' ? fontSize.lg : fontSize.xl;
  return (
    <View style={[styles.well, { width: dim, height: dim }, style]}>
      <Text style={[styles.emoji, { fontSize: font }]}>{emoji}</Text>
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
  emoji: {
    textAlign: 'center',
    lineHeight: fontSize['2xl'],
  },
});
