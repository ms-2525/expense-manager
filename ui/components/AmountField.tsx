import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  processAmountInput,
  type AmountDisplayFormat,
} from '@/domain/money';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type AmountFieldProps = {
  label: string;
  value: string;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol?: string;
  hint?: string;
  editable?: boolean;
  onChangeValue: (next: string) => void;
};

/**
 * Amount input: max 2 decimals (or none in integer mode), live grouping commas.
 */
export function AmountField({
  label,
  value,
  amountDisplayFormat,
  currencySymbol = '₹',
  hint,
  editable = true,
  onChangeValue,
}: AmountFieldProps) {
  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />
      <View style={[styles.field, !editable && styles.fieldDisabled]}>
        <Text style={styles.prefix}>{currencySymbol}</Text>
        <TextInput
          value={value}
          onChangeText={(raw) =>
            onChangeValue(processAmountInput(raw, amountDisplayFormat))
          }
          placeholder={
            amountDisplayFormat === 'integer' ? '0' : '0.00'
          }
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          editable={editable}
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[14],
  },
  fieldDisabled: {
    opacity: 0.55,
  },
  prefix: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textSoft,
    marginRight: space[8],
  },
  input: {
    flex: 1,
    minHeight: space[48],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    paddingVertical: space[12],
  },
});
