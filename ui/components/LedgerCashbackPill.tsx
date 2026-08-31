/**
 * Amber cashback % pill — shared by ledger cards and cap-rule list rows.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type Props = {
  label: string;
  style?: StyleProp<ViewStyle>;
};

export function LedgerCashbackPill({ label, style }: Props) {
  return (
    <View style={[styles.pill, style]}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 2,
    maxWidth: 140,
    borderWidth: 1,
    backgroundColor: colors.warningLabelWash,
    borderColor: colors.warningLabelBorder,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.btnWarningLabel,
  },
});
