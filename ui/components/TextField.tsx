import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { FieldLabel } from '@/ui/components/FieldLabel';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type TextFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  /** Leading adornment inside the field (e.g. currency symbol). */
  prefix?: string;
  error?: string | null;
};

/** Labeled input matching Phase A form density (prototype field pattern). */
export function TextField({
  label,
  hint,
  prefix,
  error,
  style,
  editable = true,
  ...rest
}: TextFieldProps) {
  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />
      <View
        style={[
          styles.field,
          !editable && styles.fieldDisabled,
          error ? styles.fieldError : null,
        ]}
      >
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          editable={editable}
          {...rest}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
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
  fieldError: {
    borderColor: 'rgba(255, 122, 138, 0.55)',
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
  error: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
