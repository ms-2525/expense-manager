import { StyleSheet, Text, View } from 'react-native';

import { openSmsSystemSettings } from '@/capture';
import {
  SmsHelperAction,
  SmsHelperActionRow,
} from '@/ui/sms/SmsHelperAction';
import { useSms } from '@/ui/sms/SmsProvider';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import {
  colors,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

/**
 * SMS permission status card — always visible on SMS Helper settings.
 * Grant / Open settings share `SmsHelperAction` chrome.
 */
export function SmsPermissionCallout({
  variant = 'settings',
}: {
  /** Inbox: only show when permission is missing (compact). */
  variant?: 'settings' | 'inbox';
}) {
  const {
    featureAvailable,
    permissionStatus,
    permissionChecking,
    recheckPermission,
  } = useSms();

  if (!featureAvailable) {
    return null;
  }

  const granted = permissionStatus === 'granted';
  const denied = permissionStatus === 'denied';

  if (variant === 'inbox' && (granted || permissionStatus === 'unknown')) {
    return null;
  }

  const statusLabel =
    permissionStatus === 'granted'
      ? 'Granted'
      : permissionStatus === 'denied'
        ? 'Not granted'
        : 'Checking…';

  const actions = (
    <SmsHelperActionRow>
      <SmsHelperAction
        grow
        label={permissionChecking ? 'Checking…' : 'Grant permission'}
        disabled={permissionChecking}
        onPress={() => void recheckPermission()}
      />
      <SmsHelperAction
        grow
        label="Open settings"
        onPress={() => openSmsSystemSettings()}
      />
    </SmsHelperActionRow>
  );

  if (variant === 'inbox') {
    return (
      <View style={styles.inboxWrap}>
        <Text style={styles.inboxMessage}>
          SMS permission is needed to read bank messages on this device.
        </Text>
        {actions}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>SMS permission</Text>
        <View
          style={[
            styles.badge,
            granted
              ? styles.badgeOn
              : denied
                ? styles.badgeOff
                : styles.badgePending,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              granted
                ? styles.badgeTextOn
                : denied
                  ? styles.badgeTextOff
                  : styles.badgeTextPending,
            ]}
          >
            {statusLabel}
          </Text>
        </View>
      </View>
      <Text style={styles.hint}>
        Always shown here. If not granted: empty inbox + Open settings. First
        open asks in-app Yes/No, then Android system dialog.
      </Text>
      {!granted && permissionStatus !== 'unknown' ? (
        <View style={styles.actionsWrap}>{actions}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: space[14],
    paddingHorizontal: space[14],
    paddingVertical: space[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
  },
  label: {
    ...smsHelperText.title,
    flex: 1,
    minWidth: 0,
  },
  badge: {
    paddingHorizontal: space[10],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  badgeOn: {
    backgroundColor: moneyFlow.income.soft,
    borderColor: moneyFlow.income.border,
  },
  badgeOff: {
    backgroundColor: moneyFlow.expense.soft,
    borderColor: moneyFlow.expense.border,
  },
  badgePending: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.strokeStrong,
  },
  badgeText: {
    ...smsHelperText.badge,
  },
  badgeTextOn: {
    color: colors.moneyPositive,
  },
  badgeTextOff: {
    color: colors.moneyNegative,
  },
  badgeTextPending: {
    color: colors.textMuted,
  },
  hint: {
    marginTop: space[8],
    ...smsHelperText.body,
  },
  actionsWrap: {
    marginTop: space[12],
  },
  inboxWrap: {
    gap: space[12],
    marginBottom: space[16],
  },
  inboxMessage: {
    ...smsHelperText.body,
    color: colors.textSoft,
  },
});
