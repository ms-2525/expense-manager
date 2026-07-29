import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type FieldLabelProps = {
  label: string;
  /** Shown in brackets after the field name, e.g. Name (required). */
  hint?: string;
};

/**
 * Field title with optional helper in brackets on the same line.
 * Name stays uppercase; helper stays normal case for readability.
 */
export function FieldLabel({ label, hint }: FieldLabelProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}> ({hint})</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    marginBottom: space[6],
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    letterSpacing: 0,
    textTransform: 'none',
  },
});
