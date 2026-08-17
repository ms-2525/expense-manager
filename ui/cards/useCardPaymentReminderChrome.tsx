import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import {
  checkNotificationPermission,
  requestNotificationPermission,
} from '@/capture';
import { DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM } from '@/domain/creditCardStatus';
import { DEFAULT_TIME_DISPLAY_FORMAT } from '@/domain/dates';
import {
  getUserProfile,
  openAppDatabase,
  updateCardPaymentReminderPrefs,
} from '@/storage/local';
import { syncCardPaymentReminderSchedule } from '@/application/cards/syncCardPaymentReminderSchedule';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { TimeField } from '@/ui/components/TimeField';
import { Toggle } from '@/ui/components/Toggle';
import { CardPaymentReminderHeaderButton } from '@/ui/cards/CardPaymentReminderHeaderButton';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type ChromeUser = {
  userId: string;
};

/**
 * Account types header bell + settings overlay (Android only).
 * Dialog mounts in screen body — not headerRight Modal (Fabric-safe).
 */
export function useCardPaymentReminderChrome(
  user: ChromeUser | null,
  onSaved?: () => void,
): {
  headerButton: ReactNode | null;
  dialog: ReactNode;
} {
  const [enabled, setEnabled] = useState(false);
  const [timeHm, setTimeHm] = useState(DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM);
  const [timeDisplayFormat, setTimeDisplayFormat] = useState(
    DEFAULT_TIME_DISPLAY_FORMAT,
  );
  const [permissionGranted, setPermissionGranted] = useState(true);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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
    void loadPrefs();
    setVisible(true);
  }, [loadPrefs]);

  const closeDialog = useCallback(() => {
    if (!busy) setVisible(false);
  }, [busy]);

  const onSave = useCallback(async () => {
    if (!user?.userId || busy) return;
    setBusy(true);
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
      }

      const db = await openAppDatabase();
      await updateCardPaymentReminderPrefs(db, user.userId, {
        enabled,
        timeHm,
      });
      await syncCardPaymentReminderSchedule(db, user.userId);
      setVisible(false);
      onSaved?.();
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : 'Could not save reminder settings.',
      );
    } finally {
      setBusy(false);
      void refreshPermission();
    }
  }, [
    user?.userId,
    busy,
    enabled,
    timeHm,
    onSaved,
    refreshPermission,
  ]);

  const onGrantPermission = useCallback(async () => {
    setBusy(true);
    try {
      const granted = await requestNotificationPermission();
      setPermissionGranted(granted);
    } finally {
      setBusy(false);
    }
  }, []);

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
            label="Cancel"
            variant="warning"
            onPress={closeDialog}
            disabled={busy}
            style={styles.footerBtn}
          />
          <Button
            label="Save"
            variant="success"
            onPress={() => void onSave()}
            loading={busy}
            disabled={busy}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View accessibilityRole="alert">
        <Text style={styles.title}>Card payment reminder</Text>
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
  body: {
    paddingHorizontal: space[16],
    paddingTop: space[16],
    paddingBottom: space[8],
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
  footer: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: space[16],
    paddingBottom: space[14],
  },
  footerBtn: {
    flex: 1,
  },
});
