/**
 * Single emoji glyph for list rows and name-field previews.
 * Size always comes from `fontSize.emoji` (theme token).
 * Letter / digit icons get a circular monogram border.
 */

import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { SYSTEM_OTHERS_ICON } from '@/domain/masters';
import { isLetterOrNumberIcon } from '@/ui/emoji/letterIcon';
import { colors, fontSize, radii, space } from '@/ui/theme/tokens';

/** Shared glyph metrics — import for wells/pickers that need the same recipe. */
export const emojiGlyphTextStyle = {
  fontSize: fontSize.emoji,
  lineHeight: fontSize.emoji + 4,
  color: colors.textPrimary,
} as const;

type LeadingEmojiProps = {
  emoji: string;
  /** Applied to the glyph Text (emoji). Letter monograms keep fixed circle size. */
  style?: StyleProp<TextStyle>;
};

/** Inline leading emoji (ManageRowTitle, name fields). Letters/digits get a circle. */
export function LeadingEmoji({ emoji, style }: LeadingEmojiProps) {
  const isSystemOthers = emoji === SYSTEM_OTHERS_ICON;
  const monogram = isLetterOrNumberIcon(emoji);

  if (monogram) {
    return (
      <View
        style={styles.letterCircle}
        accessibilityLabel={
          isSystemOthers ? 'System icon' : `Icon ${emoji}`
        }
      >
        <Text
          style={[
            styles.letterGlyph,
            isSystemOthers && styles.systemOthers,
            style,
          ]}
        >
          {emoji}
        </Text>
      </View>
    );
  }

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
  letterCircle: {
    width: space[24],
    height: space[24],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  letterGlyph: {
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 2,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  systemOthers: {
    color: colors.textMuted,
    fontWeight: '700',
  },
});
