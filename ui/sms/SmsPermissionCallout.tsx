import { StyleSheet, Text, View } from 'react-native';

import { openSmsSystemSettings } from '@/capture';
import { Button } from '@/ui/components/Button';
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
 * Inbox denied uses `EmptyState` + Open settings (`smsInboxEmptyPaint`), not this strip.
 * Grant / Open settings use the shared 48px `Button` (same as forms / dialogs).
 */
export function SmsPermissionCallout() {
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

  const statusLabel =
    permissionStatus === 'granted'
      ? 'Granted'
      : permissionStatus === 'denied'
        ? 'Not granted'
        : 'Checking…';

  const actions = (
    <View style={styles.actionRow}>
      <Button
        label="Open settings"
        variant="warning"
        onPress={() => openSmsSystemSettings()}
        style={styles.actionBtn}
      />
      <Button
        label={permissionChecking ? 'Checking…' : 'Grant permission'}
        variant="success"
        disabled={permissionChecking}
        onPress={() => void recheckPermission()}
        style={styles.actionBtn}
      />
    </View>
  );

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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space[10],
  },
  actionBtn: {
    flex: 1,
  },
});
