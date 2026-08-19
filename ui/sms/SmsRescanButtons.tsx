import { StyleSheet, Text, View } from 'react-native';

import { screenConfirmPaint } from '@/ui/components/dialogActionPaint';
import { SmsHelperAction } from '@/ui/sms/SmsHelperAction';
import {
  smsHardRefreshAccessibilityLabel,
  smsHardRefreshLabel,
  smsRescanButtonsHint,
  smsSoftRefreshAccessibilityLabel,
  smsSoftRefreshLabel,
} from '@/ui/sms/smsRescanCopy';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { space } from '@/ui/theme/tokens';

type SmsRescanButtonsProps = {
  disabled?: boolean;
  scanning?: boolean;
  onSoftPress: () => void;
  onHardPress: () => void;
  /** Hide the short Soft vs Hard blurb (e.g. tight inbox header). */
  showHint?: boolean;
};

/**
 * Soft + Hard refresh only — shared by SMS Helper and SMS Inbox.
 * Parents open the shared confirm dialog; these buttons do not scan themselves.
 */
export function SmsRescanButtons({
  disabled = false,
  scanning = false,
  onSoftPress,
  onHardPress,
  showHint = true,
}: SmsRescanButtonsProps) {
  const busyLabel = 'Scanning…';

  return (
    <View style={styles.wrap}>
      {showHint ? (
        <Text style={styles.hint}>{smsRescanButtonsHint}</Text>
      ) : null}
      <SmsHelperAction
        size="block"
        disabled={disabled}
        {...screenConfirmPaint(false)}
        label={scanning ? busyLabel : smsSoftRefreshLabel}
        accessibilityLabel={smsSoftRefreshAccessibilityLabel}
        onPress={onSoftPress}
      />
      <SmsHelperAction
        size="block"
        disabled={disabled}
        {...screenConfirmPaint(true)}
        label={scanning ? busyLabel : smsHardRefreshLabel}
        accessibilityLabel={smsHardRefreshAccessibilityLabel}
        onPress={onHardPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: space[0],
  },
  hint: {
    ...smsHelperText.body,
    marginTop: space[16],
    marginBottom: space[4],
    paddingHorizontal: space[4],
  },
});
