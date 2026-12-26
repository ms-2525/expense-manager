import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { MotionView } from '@/ui/motion';
import { useSms } from '@/ui/sms/SmsProvider';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { colors, radii, space } from '@/ui/theme/tokens';

export function SmsSyncErrorBanner() {
  const { syncError, clearSyncError, refreshCatchUp, syncing } = useSms();

  if (!syncError) {
    return null;
  }

  return (
    <MotionView>
      <View style={styles.banner}>
        <Text style={styles.message}>{syncError}</Text>
        <View style={styles.actions}>
          <AppPressable
            onPress={() => {
              if (syncing) return;
              void refreshCatchUp();
            }}
            disabled={syncing}
            accessibilityRole="button"
            accessibilityLabel="Try SMS scan again"
            style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          >
            <Text style={styles.actionText}>Try again</Text>
          </AppPressable>
          <AppPressable
            onPress={clearSyncError}
            accessibilityRole="button"
            accessibilityLabel="Dismiss SMS sync error"
            style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          >
            <Text style={styles.actionText}>Dismiss</Text>
          </AppPressable>
        </View>
      </View>
    </MotionView>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginBottom: space[12],
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.dangerA40,
    backgroundColor: colors.dangerSoft,
    gap: space[8],
  },
  message: {
    ...smsHelperText.body,
    color: colors.textSoft,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
  },
  action: {
    alignSelf: 'flex-start',
    paddingVertical: space[4],
    paddingHorizontal: space[8],
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionText: {
    ...smsHelperText.badge,
    color: colors.moneyNegative,
  },
});
