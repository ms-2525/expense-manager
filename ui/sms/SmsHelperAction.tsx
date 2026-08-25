/**
 * Compact 2-line tile for long Soft/Hard refresh labels.
 * Grant / Open / Relearn / Clear use the shared 48px `Button`.
 * Colour = `confirmPaint` (same chip hues as Button).
 */

import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import {
  smsHelperChrome,
  smsHelperText,
} from '@/ui/sms/smsHelperStyles';
import { colors, space } from '@/ui/theme/tokens';

type SmsHelperActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Same hues as `Button` success / danger. */
  variant?: 'success' | 'danger';
  /** Slightly taller full-width CTA (rescan). */
  size?: 'compact' | 'block';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function SmsHelperAction({
  label,
  onPress,
  disabled = false,
  variant,
  size = 'compact',
  style,
  accessibilityLabel,
}: SmsHelperActionProps) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        disabled && smsHelperChrome.actionPillDisabled,
        pressed && !disabled && smsHelperChrome.actionPillPressed,
        style,
      ]}
    >
      <View
        style={[
          smsHelperChrome.actionPill,
          size === 'block' && styles.blockPill,
          variant === 'success' && styles.pillSuccess,
          variant === 'danger' && styles.pillDanger,
        ]}
      >
        <Text
          style={[
            smsHelperText.action,
            size === 'block' && styles.blockLabel,
            variant === 'success' && styles.labelSuccess,
            variant === 'danger' && styles.labelDanger,
          ]}
          numberOfLines={size === 'block' ? 2 : 1}
        >
          {label}
        </Text>
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  blockPill: {
    minHeight: 44,
    paddingVertical: space[12],
    marginTop: space[8],
  },
  blockLabel: {
    lineHeight: 18,
  },
  pillSuccess: {
    backgroundColor: colors.surface,
    borderColor: colors.btnSuccessBorder,
  },
  pillDanger: {
    backgroundColor: colors.surface,
    borderColor: colors.btnDangerBorder,
  },
  labelSuccess: {
    color: colors.btnSuccessLabel,
  },
  labelDanger: {
    color: colors.btnDangerLabel,
  },
});
