import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { useSms } from '@/ui/sms/SmsProvider';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { colors, radii, space } from '@/ui/theme/tokens';

export function SmsSyncErrorBanner() {
  const { syncError, clearSyncError } = useSms();

  if (!syncError) {
    return null;
  }

  return (
    <View style={styles.banner}>
      <Text style={styles.message}>{syncError}</Text>
      <AppPressable
        onPress={clearSyncError}
        accessibilityRole="button"
        accessibilityLabel="Dismiss SMS sync error"
        style={({ pressed }) => [styles.dismiss, pressed && styles.dismissPressed]}
      >
        <Text style={styles.dismissText}>Dismiss</Text>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginBottom: space[12],
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 138, 0.4)',
    backgroundColor: colors.dangerSoft,
    gap: space[8],
  },
  message: {
    ...smsHelperText.body,
    color: colors.textSoft,
    lineHeight: 18,
  },
  dismiss: {
    alignSelf: 'flex-start',
    paddingVertical: space[4],
    paddingHorizontal: space[8],
  },
  dismissPressed: {
    opacity: 0.85,
  },
  dismissText: {
    ...smsHelperText.badge,
    color: colors.moneyNegative,
  },
});
