/**
 * Compact primary action for long Soft/Hard refresh labels (2 lines).
 * Grant / Open / Relearn / Clear use the shared 48px `Button`.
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
import { space } from '@/ui/theme/tokens';

type SmsHelperActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** When true, grows to fill a row (permission dual actions). */
  grow?: boolean;
  /** Slightly taller full-width CTA (rescan). */
  size?: 'compact' | 'block';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function SmsHelperAction({
  label,
  onPress,
  disabled = false,
  grow = false,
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
        grow && smsHelperChrome.actionHit,
        disabled && smsHelperChrome.actionPillDisabled,
        pressed && !disabled && smsHelperChrome.actionPillPressed,
        style,
      ]}
    >
      <View
        style={[
          smsHelperChrome.actionPill,
          size === 'block' && styles.blockPill,
        ]}
      >
        <Text
          style={[
            smsHelperText.action,
            size === 'block' && styles.blockLabel,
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
});
