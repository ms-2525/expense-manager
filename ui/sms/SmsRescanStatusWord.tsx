import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, fonts } from '@/ui/theme/tokens';

export type SmsRescanVisibility = 'shown' | 'hidden';

const visibilityColors: Record<SmsRescanVisibility, string> = {
  shown: colors.btnSuccessLabel,
  hidden: colors.btnDangerLabel,
};

type SmsRescanStatusWordProps = {
  visibility: SmsRescanVisibility;
  children: string;
  style?: StyleProp<TextStyle>;
};

/** Inline emphasis — green when the item appears in the list, red when it does not. */
export function SmsRescanStatusWord({
  visibility,
  children,
  style,
}: SmsRescanStatusWordProps) {
  return (
    <Text style={[styles.word, { color: visibilityColors[visibility] }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: fonts.semibold,
  },
});
