/**
 * Tappable “N SMS” on suggestion and already-mapped cards.
 */

import { StyleSheet, Text } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

type Props = {
  count: number;
  onPress: () => void;
};

export function SmsCountButton({ count, onPress }: Props) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${count} SMS`}
      onPress={onPress}
      hitSlop={6}
    >
      <Text style={styles.smsCount}>{count} SMS</Text>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  smsCount: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
    textDecorationLine: 'underline',
  },
});
