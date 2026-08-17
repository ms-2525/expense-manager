/**
 * Sticky strip on read-only detail screens (transaction, recurring template,
 * account notes). Permanent until a global toast system exists.
 */

import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export const VIEW_ONLY_HINT =
  'View only page · Tap Edit (top right) to change';

export function ViewOnlyHintStrip({
  message = VIEW_ONLY_HINT,
}: {
  message?: string;
}) {
  return (
    <View
      style={styles.strip}
      accessibilityRole="text"
      accessibilityLabel={message}
    >
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingVertical: space[8],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
    backgroundColor: colors.primarySoft,
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    textAlign: 'center',
  },
});
