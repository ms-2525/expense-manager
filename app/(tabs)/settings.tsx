import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  InteractionManager,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
} from '@/domain/dates';
import {
  AMOUNT_DISPLAY_FORMAT_LABELS,
  TIME_DISPLAY_FORMAT_LABELS,
} from '@/ui/presentation';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppHeader } from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import {
  SettingsDivider,
  SettingsGroup,
  SettingsRow,
} from '@/ui/components/SettingsList';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import {
  fetchSettingsScreenSnapshot,
  readSettingsScreenCache,
  writeSettingsScreenCache,
  type SettingsScreenSnapshot,
} from '@/ui/screens/settingsScreenSnapshot';
import { useSmsOptional } from '@/ui/sms/SmsProvider';
import { usePinLockOptional } from '@/ui/pin/PinLockProvider';
import { SMS_MAPPINGS_ENABLED } from '@/features/smsMappings/config';
import { pushSettingsScreen } from '@/ui/navigation/settingsNavigation';
import { colors, fonts, fontSize, settingsSectionAccents, space } from '@/ui/theme/tokens';

const SAMPLE_ISO = '2026-01-05';
const SAMPLE_HM = '14:30';

export default function SettingsScreen() {
  const router = useRouter();
  const { mode, userId } = useDataMode();
  const sms = useSmsOptional();
  const pinLock = usePinLockOptional();
  const tabBarScrollPad = useTabBarScrollPadding();
  // Cold cache must not paint format defaults (₹ / DD-MM-YYYY / …) — that
  // flashes wrong prefs until profile fetch lands. Prefer cache or a spinner.
  const [snapshot, setSnapshot] = useState<SettingsScreenSnapshot | null>(() =>
    readSettingsScreenCache(),
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const hasPaintedRef = useRef(snapshot != null);

  const smsNeedsPermission =
    Platform.OS === 'android' &&
    sms?.featureAvailable === true &&
    sms.permissionStatus === 'denied';

  useFocusEffect(
    useCallback(() => {
      void pinLock?.refreshPinStatus();
      if (!userId) return;
      let cancelled = false;
      // Re-read: tabs shell may have warmed the cache after first mount.
      if (!hasPaintedRef.current) {
        const warmed = readSettingsScreenCache();
        if (warmed) {
          hasPaintedRef.current = true;
          setSnapshot(warmed);
        }
      }
      void (async () => {
        try {
          const next = await fetchSettingsScreenSnapshot(userId);
          if (cancelled) return;
          // Defer only when replacing already-painted content (avoids mid-fade
          // jitter). First real paint applies immediately — no default flash.
          if (hasPaintedRef.current) {
            await new Promise<void>((resolve) => {
              InteractionManager.runAfterInteractions(() => resolve());
            });
            if (cancelled) return;
          }
          writeSettingsScreenCache(next);
          hasPaintedRef.current = true;
          setSnapshot(next);
          setLoadError(null);
        } catch (e) {
          if (cancelled) return;
          const message =
            e instanceof Error ? e.message : 'Could not load settings.';
          setLoadError(message);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, pinLock, retryNonce]),
  );

  const modeLabel =
    mode === 'online' ? 'Online' : mode === 'offline' ? 'Offline' : '—';
  const modeDetail =
    mode === 'online'
      ? 'Cloud account wiring lands in a later release. Mode stays fixed after setup.'
      : 'All data stays on this device. Excel backup is the safety net.';

  if (!snapshot) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader
          title="Settings"
          titleColor={tabBarAccent('settings')}
          style={{ marginBottom: space[8] }}
        />
        <View style={styles.centered}>
          {loadError ? (
            <LoadErrorState
              title="Could not load settings"
              body={loadError}
              onRetry={() => setRetryNonce((n) => n + 1)}
            />
          ) : (
            <LoadingSpinner />
          )}
        </View>
      </Screen>
    );
  }

  const dateSample = formatIsoForDisplay(SAMPLE_ISO, snapshot.dateFormat, {
    withWeekday: false,
  });
  const timeSample = formatHmForDisplay(SAMPLE_HM, snapshot.timeFormat);
  const timeLabel = TIME_DISPLAY_FORMAT_LABELS[snapshot.timeFormat].title;
  const amountSummary = AMOUNT_DISPLAY_FORMAT_LABELS[snapshot.amountFormat].title;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Settings"
        titleColor={tabBarAccent('settings')}
        style={{ marginBottom: space[8] }}
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        removeClippedSubviews={false}
      >
        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}
        <SettingsGroup label="Data" accent={settingsSectionAccents.data}>
          <SettingsRow
            accent={settingsSectionAccents.data}
            icon="cloud-offline-outline"
            title="Storage mode"
            value={modeLabel}
            detail={modeDetail}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.data}
            icon="cloud-upload-outline"
            title="Backup & Restore"
            value=""
            detail="Excel import/export and full app backup"
            onPress={() => pushSettingsScreen(router, '/settings/backup-restore' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup label="Display" accent={settingsSectionAccents.display}>
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="cash-outline"
            title="Currency"
            value={snapshot.currencySummary}
            detail="Symbol on money labels (does not rewrite amounts)"
            onPress={() => pushSettingsScreen(router, '/settings/currency' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calendar-outline"
            title="Date & time format"
            value={snapshot.dateFormat}
            detail={`Example: ${dateSample} · ${timeSample}`}
            detailValue={timeLabel}
            onPress={() => pushSettingsScreen(router, '/settings/date-format' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calculator-outline"
            title="Amount format"
            value={amountSummary}
            detail="How money appears and is typed"
            onPress={() => pushSettingsScreen(router, '/settings/amount-format' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calendar-number-outline"
            title="Financial year"
            value={`${snapshot.fySummary} start`}
            detail="Start month for Current financial year on Home"
            onPress={() => pushSettingsScreen(router, '/settings/financial-year' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup label="Masters" accent={settingsSectionAccents.masters}>
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="git-branch-outline"
            title="Master scope"
            value={snapshot.scopeSummary}
            detail="Global vs Account-wise list for each master type"
            onPress={() => pushSettingsScreen(router, '/settings/master-scope' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="wallet-outline"
            title="Accounts"
            value={snapshot.accountSummary}
            detail="Add accounts and drag to set Home order"
            onPress={() => pushSettingsScreen(router, '/settings/accounts' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="pricetags-outline"
            title="Account types"
            value={snapshot.typeSummary}
            detail="Add, rename, delete types and set list order"
            onPress={() => pushSettingsScreen(router, '/settings/account-types' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="grid-outline"
            title="Categories"
            value={snapshot.categorySummary}
            detail="Income/expense lists, Others, subcategories"
            scope={snapshot.masterScopes?.category}
            onPress={() => pushSettingsScreen(router, '/settings/categories' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="card-outline"
            title="Payment modes"
            value={snapshot.modeSummary}
            detail="UPI, Cash, Card, and custom modes"
            scope={snapshot.masterScopes?.payment_mode}
            onPress={() => pushSettingsScreen(router, '/settings/payment-modes' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="bookmark-outline"
            title="Tags"
            value={snapshot.tagSummary}
            detail="Multi-select labels for transactions"
            scope={snapshot.masterScopes?.tag}
            onPress={() => pushSettingsScreen(router, '/settings/tags' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="person-outline"
            title="Payees"
            value={snapshot.payeeSummary}
            detail="People and businesses you pay or receive from"
            scope={snapshot.masterScopes?.payee}
            onPress={() => pushSettingsScreen(router, '/settings/payees' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            iconText="%"
            title="Cashback rates"
            value={snapshot.cashbackSummary}
            detail="Quick-pick percentages on expense and income"
            scope={snapshot.masterScopes?.cashback_rate}
            onPress={() => pushSettingsScreen(router, '/settings/cashback-rates' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup
          label="Intelligence"
          accent={settingsSectionAccents.intelligence}
        >
          <SettingsRow
            accent={settingsSectionAccents.intelligence}
            icon="repeat-outline"
            title="Recurring"
            value={snapshot.recurringSummary}
            detail="Templates for rent, salary, and transfers"
            onPress={() => pushSettingsScreen(router, '/settings/recurring' as Href)}
          />
          {Platform.OS === 'android' ? (
            <>
              <SettingsDivider />
              <SettingsRow
                accent={settingsSectionAccents.intelligence}
                icon="chatbubble-ellipses-outline"
                title="SMS Helper"
                value={smsNeedsPermission ? '!' : ''}
                valueColor={
                  smsNeedsPermission
                    ? settingsSectionAccents.intelligence.solid
                    : undefined
                }
                detail={
                  smsNeedsPermission
                    ? 'Allow SMS access on this device'
                    : 'Keywords, account match, Soft / Hard refresh'
                }
                onPress={() => pushSettingsScreen(router, '/settings/sms-helper' as Href)}
              />
              {SMS_MAPPINGS_ENABLED ? (
                <>
                  <SettingsDivider />
                  <SettingsRow
                    accent={settingsSectionAccents.intelligence}
                    icon="git-compare-outline"
                    title="SMS mappings"
                    value=""
                    detail="If the SMS says this, fill that category, subcategory, or payee"
                    onPress={() =>
                      pushSettingsScreen(router, '/settings/sms-mappings' as Href)
                    }
                  />
                </>
              ) : null}
            </>
          ) : null}
        </SettingsGroup>

        <SettingsGroup
          label="Security"
          accent={settingsSectionAccents.soon}
        >
          <SettingsRow
            accent={settingsSectionAccents.soon}
            icon="lock-closed-outline"
            title="App PIN"
            value={pinLock?.pinEnabled ? 'On' : 'Off'}
            detail="Optional local PIN for privacy."
            onPress={() => pushSettingsScreen(router, '/settings/app-pin' as Href)}
          />
        </SettingsGroup>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
