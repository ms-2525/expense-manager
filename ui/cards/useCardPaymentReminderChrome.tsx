import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import {
  checkNotificationPermission,
  requestExactAlarmPermission,
  requestNotificationPermission,
} from '@/capture';
import { DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM } from '@/domain/creditCardStatus';
import { DEFAULT_TIME_DISPLAY_FORMAT } from '@/domain/dates';
import {
  getUserProfile,
  openAppDatabase,
  updateCardPaymentReminderPrefs,
} from '@/storage/local';
import {
  hasCardExactAlarmBeenAsked,
  markCardExactAlarmAsked,
} from '@/storage/prefs/cardExactAlarmAsk';
import { syncCardPaymentReminderSchedule } from '@/application/cards/syncCardPaymentReminderSchedule';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { TimeField } from '@/ui/components/TimeField';
import { Toggle } from '@/ui/components/Toggle';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { CardPaymentReminderHeaderButton } from '@/ui/cards/CardPaymentReminderHeaderButton';
import { shouldAskCardExactAlarm } from '@/ui/cards/cardExactAlarmPrompt';
import { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type ChromeUser = {
  userId: string;
};

/**
 * Account types header bell + settings overlay (Android only).
 * Dialog mounts in screen body — not headerRight Modal (Fabric-safe).
 * Save / Grant that open Android permission screens use
 * `useHideOverlayForSystemScreen` so Back does not flash a hidden dialog.
 */
export function useCardPaymentReminderChrome(
  user: ChromeUser | null,
  onSaved?: () => void,
): {
  headerButton: ReactNode | null;
  dialog: ReactNode;
} {
  const [enabled, setEnabled] = useState(false);
  const [persistedEnabled, setPersistedEnabled] = useState(false);
  const [timeHm, setTimeHm] = useState(DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM);
  const [timeDisplayFormat, setTimeDisplayFormat] = useState(
    DEFAULT_TIME_DISPLAY_FORMAT,
  );
  const [permissionGranted, setPermissionGranted] = useState(true);
  const [visible, setVisible] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { away, busy: tripBusy, showAgain, runAway } =
    useHideOverlayForSystemScreen();
  const busy = tripBusy || saveBusy;

  const refreshPermission = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      setPermissionGranted(await checkNotificationPermission());
    } catch {
      // Keep last snapshot on transient native failures.
    }
  }, []);

  const loadPrefs = useCallback(async () => {
    if (!user?.userId || Platform.OS !== 'android') return;
    setLoadError(null);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, user.userId);
      if (profile) {
        setEnabled(profile.cardPaymentReminderEnabled);
        setPersistedEnabled(profile.cardPaymentReminderEnabled);
        setTimeHm(profile.cardPaymentReminderTimeHm);
        setTimeDisplayFormat(profile.timeDisplayFormat);
      }
      await refreshPermission();
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : 'Could not load reminder settings.',
      );
    }
  }, [user?.userId, refreshPermission]);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refreshPermission();
    });
    return () => sub.remove();
  }, [refreshPermission]);

  const openDialog = useCallback(() => {
    const interrupted = showAgain();
    setVisible(true);
    // A fresh open reloads the saved reminder. Bringing the dialog back
    // during Save must keep the switch and time the user has not saved yet.
    if (!interrupted) void loadPrefs();
  }, [loadPrefs, showAgain]);

  const closeDialog = useCallback(() => {
    if (!busy) setVisible(false);
  }, [busy]);

  const persist = useCallback(
    async (stillCurrent: () => boolean) => {
      if (!user?.userId) return;
      setLoadError(null);
      try {
        if (enabled) {
          const granted = await requestNotificationPermission();
          setPermissionGranted(granted);
          if (!granted) {
            setEnabled(false);
            setLoadError(
              'Notification permission is required for daily card payment reminders.',
            );
            return;
          }
          if (
            shouldAskCardExactAlarm({
              enabled,
              persistedEnabled,
              alreadyAsked: await hasCardExactAlarmBeenAsked(),
            })
          ) {
            // Mark first: the settings page resolves only after the user
            // returns, and we must not re-prompt on every later Save.
            await markCardExactAlarmAsked();
            await requestExactAlarmPermission();
          }
        }

        if (!stillCurrent()) return;
        const db = await openAppDatabase();
        await updateCardPaymentReminderPrefs(db, user.userId, {
          enabled,
          timeHm,
        });
        await syncCardPaymentReminderSchedule(db, user.userId);
        setPersistedEnabled(enabled);
        if (!stillCurrent()) return;
        setVisible(false);
        onSaved?.();
      } catch (e) {
        setLoadError(
          e instanceof Error ? e.message : 'Could not save reminder settings.',
        );
      } finally {
        void refreshPermission();
      }
    },
    [
      user?.userId,
      enabled,
      persistedEnabled,
      timeHm,
      onSaved,
      refreshPermission,
    ],
  );

  const onSave = useCallback(async () => {
    if (!user?.userId || busy) return;
    const askExact =
      enabled &&
      shouldAskCardExactAlarm({
        enabled,
        persistedEnabled,
        alreadyAsked: await hasCardExactAlarmBeenAsked(),
      });
    const needsSystemScreen = enabled && (!permissionGranted || askExact);
    if (needsSystemScreen) {
      await runAway(persist);
      return;
    }
    setSaveBusy(true);
    try {
      await persist(() => true);
    } finally {
      setSaveBusy(false);
    }
  }, [
    user?.userId,
    busy,
    enabled,
    persistedEnabled,
    permissionGranted,
    persist,
    runAway,
  ]);

  const onGrantPermission = useCallback(() => {
    void runAway(async () => {
      const granted = await requestNotificationPermission();
      setPermissionGranted(granted);
    });
  }, [runAway]);

  if (Platform.OS !== 'android' || !user?.userId) {
    return { headerButton: null, dialog: null };
  }

  const needsAttention = enabled && !permissionGranted;

  const headerButton = (
    <CardPaymentReminderHeaderButton
      needsAttention={needsAttention}
      onPress={openDialog}
    />
  );

  const dialog = away ? null : (
    <CenteredOverlay
      visible={visible}
      onDismiss={closeDialog}
      dismissOnBackdrop={!busy}
      motionVariant="dialog"
      cardStyle={styles.card}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          safeArea={false}
          onCancel={closeDialog}
          onSave={onSave}
          saving={busy}
          cancelDisabled={busy}
        />
      }
    >
      <View accessibilityRole="alert">
        <Text style={selectSheetStyles.sheetTitle}>Card payment reminder</Text>
        <Text style={styles.message}>
          Two Android alerts at this time: payment pending (if any closed
          statement still owes), then statement generated 5 seconds later
          (morning after cycle day — 13 → 14th). Tap either to open Cards.
        </Text>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Daily reminder</Text>
          <Toggle
            value={enabled}
            onValueChange={setEnabled}
            disabled={busy}
          />
        </View>

        <TimeField
          label="Reminder time"
          valueHm={timeHm}
          timeDisplayFormat={timeDisplayFormat}
          hint="Local time on your phone"
          editable={!busy}
          compact
          onChangeHm={(next) => {
            if (next) setTimeHm(next);
          }}
        />

        {needsAttention ? (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionTitle}>
              Notifications permission missing
            </Text>
            <Text style={styles.permissionHint}>
              Turn on reminders only after Android allows notifications for this
              app.
            </Text>
            <Button
              label="Grant permission"
              variant="success"
              onPress={() => void onGrantPermission()}
              loading={busy}
              disabled={busy}
              style={styles.grantBtn}
            />
          </View>
        ) : null}

        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}
      </View>
    </CenteredOverlay>
  );

  return { headerButton, dialog };
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.dialogAccentWarning,
  },
  message: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: 22,
    color: colors.textSoft,
  },
  toggleRow: {
    marginTop: space[14],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  toggleLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    flex: 1,
  },
  permissionBox: {
    marginTop: space[12],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    padding: space[12],
    gap: space[8],
  },
  permissionTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  permissionHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
  grantBtn: {
    alignSelf: 'stretch',
  },
  error: {
    marginTop: space[10],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
