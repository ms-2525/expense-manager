import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { OverlaySheetFooter } from '@/ui/components/selectSheetStyles';
import {
  WarningDialogBody,
  warningDialogStyles,
} from '@/ui/components/WarningDialog';
import {
  grantMissingSmsOsPermissions,
  loadSmsOsPermissions,
  openSmsOsPermissionSettings,
  type SmsOsPermissionsSnapshot,
} from '@/ui/sms/smsOsPermissions';
import { SmsHelperPermissionsHeaderButton } from '@/ui/sms/SmsHelperPermissionsHeaderButton';
import { colors } from '@/ui/theme/tokens';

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
      bodyStyle={warningDialogStyles.body}
      footer={
        <OverlaySheetFooter>
          <Button
            label="Open settings"
            variant="warning"
            onPress={() => void onOpenSettings()}
            disabled={busy}
          />
          <Button
            label="Grant permission"
            variant="success"
            onPress={() => void onGrant()}
            loading={busy}
            disabled={busy}
          />
        </OverlaySheetFooter>
      }
    >
      <WarningDialogBody
        title="Permissions for live SMS"
        message="Live bank alerts need these three Android allowances. Grant asks in-app where possible; Open settings jumps to the system screens."
        details={snapshot.rows.map((row) => ({
          label: row.label,
          value: row.granted ? 'Granted' : 'Missing',
          valueColor: row.granted
            ? colors.moneyPositive
            : colors.moneyNegative,
        }))}
        footnote="Battery: set App battery → Unrestricted so Android does not sleep the live listener."
      />
    </CenteredOverlay>
  );

  return { headerButton, dialog };
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.dialogAccentWarning,
  },
});
