import { useCallback, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  grantMissingSmsOsPermissions,
  loadSmsOsPermissions,
  openSmsOsPermissionSettings,
  type SmsOsPermissionsSnapshot,
} from '@/ui/sms/smsOsPermissions';
import { SmsHelperPermissionsHeaderButton } from '@/ui/sms/SmsHelperPermissionsHeaderButton';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

const EMPTY: SmsOsPermissionsSnapshot = {
  rows: [
    { key: 'sms', label: 'SMS read', granted: false },
    { key: 'notifications', label: 'Notifications', granted: false },
    { key: 'battery', label: 'Battery unrestricted', granted: false },
  ],
  allGranted: false,
};

/**
 * SMS Helper header action + permissions popup (SMS, notifications, battery).
 * Does not replace SmsPermissionCallout — additive only.
 */
export function SmsHelperPermissionsHeader() {
  const [snapshot, setSnapshot] = useState<SmsOsPermissionsSnapshot>(EMPTY);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setSnapshot(await loadSmsOsPermissions());
    } catch {
      // Keep last snapshot — transient native failures should not blank the icon.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const sub = AppState.addEventListener('change', (next) => {
        if (next === 'active') void refresh();
      });
      return () => sub.remove();
    }, [refresh]),
  );

  const openDialog = useCallback(() => {
    void refresh();
    setVisible(true);
  }, [refresh]);

  const closeDialog = useCallback(() => {
    if (busy) return;
    setVisible(false);
  }, [busy]);

  const onGrant = useCallback(async () => {
    setBusy(true);
    try {
      const next = await grantMissingSmsOsPermissions(snapshot);
      setSnapshot(next);
      if (next.allGranted) setVisible(false);
    } finally {
      setBusy(false);
    }
  }, [snapshot]);

  const onOpenSettings = useCallback(async () => {
    setBusy(true);
    try {
      await openSmsOsPermissionSettings(snapshot);
    } finally {
      setBusy(false);
      void refresh();
    }
  }, [snapshot, refresh]);

  return (
    <View style={styles.wrap}>
      <SmsHelperPermissionsHeaderButton
        needsAttention={!snapshot.allGranted}
        onPress={openDialog}
      />
      <CenteredOverlay
        visible={visible}
        onDismiss={closeDialog}
        dismissOnBackdrop={!busy}
        motionVariant="dialog"
        cardStyle={styles.card}
        bodyStyle={styles.body}
      >
        <View accessibilityRole="alert">
          <Text style={styles.title}>Permissions for live SMS</Text>
          <Text style={styles.message}>
            Live bank alerts need these three Android allowances. Grant asks
            in-app where possible; Open settings jumps to the system screens.
          </Text>

          <View style={styles.detailsBox}>
            {snapshot.rows.map((row, index) => (
              <View
                key={row.key}
                style={[
                  styles.detailRow,
                  index === snapshot.rows.length - 1 && styles.detailRowLast,
                ]}
              >
                <Text style={styles.detailLabel}>{row.label}</Text>
                <Text
                  style={[
                    styles.detailValue,
                    !row.granted && styles.detailValueMissing,
                  ]}
                >
                  {row.granted ? 'Granted' : 'Missing'}
                </Text>
              </View>
            ))}
          </View>

          <Text style={styles.footnote}>
            Battery: set App battery → Unrestricted so Android does not sleep
            the live listener.
          </Text>

          <View style={styles.actions}>
            <Button
              label="Open settings"
              variant="warning"
              onPress={() => void onOpenSettings()}
              disabled={busy}
              style={styles.actionBtn}
            />
            <Button
              label="Grant permission"
              variant="success"
              onPress={() => void onGrant()}
              loading={busy}
              disabled={busy}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </CenteredOverlay>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  card: {
    borderColor: colors.dialogAccentWarning,
  },
  body: {
    paddingHorizontal: space[16],
    paddingTop: space[16],
    paddingBottom: space[14],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  message: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: 22,
    color: colors.textSoft,
  },
  detailsBox: {
    marginTop: space[14],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    paddingVertical: space[8],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  detailValue: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.moneyPositive,
    textAlign: 'right',
  },
  detailValueMissing: {
    color: colors.moneyNegative,
  },
  footnote: {
    marginTop: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
  actions: {
    marginTop: space[16],
    flexDirection: 'row',
    gap: space[10],
  },
  actionBtn: {
    flex: 1,
  },
});
