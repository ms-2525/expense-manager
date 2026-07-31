/**
 * Single emoji glyph for list rows and name-field previews.
 * Size always comes from `fontSize.emoji` (theme token).
 */

import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, fontSize } from '@/ui/theme/tokens';

/** Shared glyph metrics — import for wells/pickers that need the same recipe. */
export const emojiGlyphTextStyle = {
  fontSize: fontSize.emoji,
  lineHeight: fontSize.emoji + 4,
  color: colors.textPrimary,
} as const;

type LeadingEmojiProps = {
  emoji: string;
  style?: StyleProp<TextStyle>;
};

/** Inline leading emoji (ManageRowTitle, name fields). */
export function LeadingEmoji({ emoji, style }: LeadingEmojiProps) {
  return (
    <Text
      style={[styles.leading, style]}
      accessibilityLabel={`Icon ${emoji}`}
    >
      {emoji}
    </Text>
  );
}

const styles = StyleSheet.create({
  leading: {
    ...emojiGlyphTextStyle,
    flexShrink: 0,
  },
});
