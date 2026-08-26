import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type DaysPillTone = 'grey' | 'ok' | 'warn';

type DaysPillProps = {
  label: string;
  tone?: DaysPillTone;
  align?: 'start' | 'center';
  /** Override outer layout (e.g. no top margin in a row). */
  style?: StyleProp<ViewStyle>;
};

export function DaysPill({
  label,
  tone = 'grey',
  align = 'start',
  style,
}: DaysPillProps) {
  return (
    <View
      style={[
        styles.pill,
        align === 'center' && styles.pillCenter,
        tone === 'ok' && styles.ok,
        tone === 'warn' && styles.warn,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          tone === 'ok' && styles.textOk,
          tone === 'warn' && styles.textWarn,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    marginTop: space[4],
    paddingHorizontal: space[8],
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.slateA18,
    borderWidth: 1,
    borderColor: colors.slateA28,
  },
  pillCenter: {
    alignSelf: 'center',
  },
  ok: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successA35,
  },
  warn: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerA35,
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  textOk: {
    color: colors.moneyPositive,
  },
  textWarn: {
    color: colors.moneyNegative,
  },
});
