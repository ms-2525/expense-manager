import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { SmsHelperFeatureToggles } from '@/storage/local/smsHelper';
import { syncSmsLiveTrayGate } from '@/ui/sms/syncSmsLiveTrayGate';
import { openAppDatabase, updateSmsHelperFeatureToggles } from '@/storage/local';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { Toggle } from '@/ui/components/Toggle';
import {
  WarningDialogBody,
  warningDialogStyles,
} from '@/ui/components/WarningDialog';
import { ensureSmsNotificationSetup } from '@/ui/sms/notifications';
import { SmsHelperFeatureHeaderButton } from '@/ui/sms/SmsHelperFeatureHeaderButton';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type Props = {
  userId: string | null;
  toggles: SmsHelperFeatureToggles;
  onTogglesChange: (next: SmsHelperFeatureToggles) => void;
  /** Soft refresh (90×100) after parsing turns On. */
  onParsingTurnedOn: () => Promise<void>;
};

/**
 * SMS Helper feature chrome: header icon (left of permissions) + toggle dialog.
 */
export function useSmsHelperFeatureChrome({
  userId,
  toggles,
  onTogglesChange,
  onParsingTurnedOn,
}: Props): {
  headerButton: ReactNode;
  dialog: ReactNode;
} {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const { showError, noticeDialog } = useNoticeDialog();

  const openDialog = useCallback(() => setVisible(true), []);

  const closeDialog = useCallback(() => {
    if (busy) return;
    setVisible(false);
  }, [busy]);

  const persistToggles = useCallback(
    async (patch: Partial<SmsHelperFeatureToggles>) => {
      if (!userId) return;
      setBusy(true);
      try {
        const db = await openAppDatabase();
        const saved = await updateSmsHelperFeatureToggles(db, userId, patch);
        await syncSmsLiveTrayGate(db, userId, saved);
        onTogglesChange({
          parsingEnabled: saved.parsingEnabled,
          liveNotificationsEnabled: saved.liveNotificationsEnabled,
        });
        if (patch.parsingEnabled) {
          await onParsingTurnedOn();
        }
      } catch (error) {
        showError('Could not update SMS capture', error);
      } finally {
        setBusy(false);
      }
    },
    [userId, onTogglesChange, onParsingTurnedOn, showError],
  );

  const onParsingChange = useCallback(
    (next: boolean) => {
      void persistToggles({ parsingEnabled: next });
    },
    [persistToggles],
  );

  const onLiveChange = useCallback(
    (next: boolean) => {
      if (!toggles.parsingEnabled) return;
      void (async () => {
        try {
          if (next) {
            // Arm tray channel + POST_NOTIFICATIONS before the first bank SMS.
            const ready = await ensureSmsNotificationSetup();
            if (!ready) return;
          }
          await persistToggles({ liveNotificationsEnabled: next });
        } catch (error) {
          showError('Could not enable live SMS notifications', error);
        }
      })();
    },
    [persistToggles, toggles.parsingEnabled, showError],
  );

  const headerButton = (
    <SmsHelperFeatureHeaderButton
      parsingEnabled={toggles.parsingEnabled}
      onPress={openDialog}
    />
  );

  const liveEffective =
    toggles.parsingEnabled && toggles.liveNotificationsEnabled;

  const dialog = (
    <>
    <CenteredOverlay
      visible={visible}
      onDismiss={closeDialog}
      dismissOnBackdrop={!busy}
      motionVariant="dialog"
      cardStyle={styles.card}
      bodyStyle={warningDialogStyles.body}
    >
      <WarningDialogBody
        title="SMS capture"
        message="Turn parsing on to scan bank SMS on this device. Live notifications need parsing on and post a tray alert when a new candidate arrives."
      >
      <View style={styles.toggleRow}>
        <View style={styles.toggleText}>
          <Text style={styles.toggleLabel}>SMS parsing</Text>
          <Text style={styles.toggleHint}>
            Off hides the inbox until you turn this on here.
          </Text>
        </View>
        <Toggle
          value={toggles.parsingEnabled}
          onValueChange={onParsingChange}
          disabled={busy}
        />
      </View>

      <View style={[styles.toggleRow, styles.toggleRowLast]}>
        <View style={styles.toggleText}>
          <Text style={styles.toggleLabel}>Live notifications</Text>
          <Text style={styles.toggleHint}>
            Tray alert when a new bank SMS matches your filters. Turning this on
            asks for Android notification permission first.
          </Text>
        </View>
        <Toggle
          value={liveEffective}
          onValueChange={onLiveChange}
          disabled={busy || !toggles.parsingEnabled}
        />
      </View>
      </WarningDialogBody>
    </CenteredOverlay>
    {noticeDialog}
    </>
  );

  return { headerButton, dialog };
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.dialogAccentWarning,
  },
  toggleRow: {
    marginTop: space[16],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  toggleRowLast: {
    marginTop: space[14],
  },
  toggleText: {
    flex: 1,
    minWidth: 0,
  },
  toggleLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  toggleHint: {
    marginTop: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
});
