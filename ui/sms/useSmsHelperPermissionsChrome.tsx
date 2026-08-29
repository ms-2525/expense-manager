import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  grantMissingSmsOsPermissions,
  loadSmsOsPermissions,
  openSmsOsPermissionSettings,
  type SmsOsPermissionsSnapshot,
} from '@/ui/sms/smsOsPermissions';
import { SmsHelperPermissionsHeaderButton } from '@/ui/sms/SmsHelperPermissionsHeaderButton';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

const EMPTY: SmsOsPermissionsSnapshot = {
  rows: [
    { key: 'sms', label: 'SMS read', granted: false },
    { key: 'notifications', label: 'Notifications', granted: false },
    { key: 'battery', label: 'Battery unrestricted', granted: false },
  ],
  allGranted: false,
};

/**
 * SMS Helper permissions chrome: header icon + dialog.
 * Dialog mounts in the screen body (not `headerRight`) — Fabric can crash when
 * a Modal is owned by the native stack header.
 */
export function useSmsHelperPermissionsChrome(refreshToken = 0): {
  headerButton: ReactNode;
  dialog: ReactNode;
} {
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

  useEffect(() => {
    void refresh();
  }, [refresh, refreshToken]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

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

  const headerButton = (
    <SmsHelperPermissionsHeaderButton
      needsAttention={!snapshot.allGranted}
      onPress={openDialog}
    />
  );

  const dialog = (
    <CenteredOverlay
      visible={visible}
      onDismiss={closeDialog}
      dismissOnBackdrop={!busy}
      motionVariant="dialog"
      cardStyle={styles.card}
      bodyStyle={styles.body}
      footer={
        <View style={styles.footer}>
          <Button
            label="Open settings"
            variant="warning"
            onPress={() => void onOpenSettings()}
            disabled={busy}
            style={styles.footerBtn}
          />
          <Button
            label="Grant permission"
            variant="success"
            onPress={() => void onGrant()}
            loading={busy}
            disabled={busy}
            style={styles.footerBtn}
          />
        </View>
      }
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
          Battery: set App battery → Unrestricted so Android does not sleep the
          live listener.
        </Text>
      </View>
    </CenteredOverlay>
  );

  return { headerButton, dialog };
}

const styles = StyleSheet.create({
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
  /** Same sticky footer family as Search Filters / Analysis custom range. */
  footer: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  footerBtn: {
    flex: 1,
  },
});
