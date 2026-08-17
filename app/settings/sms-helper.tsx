import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { Fragment, useCallback, useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SMS_AUTOFILL_SETTINGS_PATH } from '@/features/smsAutofill';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { SmsAccountKeywordEditor } from '@/ui/sms/SmsAccountKeywordEditor';
import { SmsDateFormatsSection } from '@/ui/sms/SmsDateFormatsSection';
import { useSmsHelperPermissionsChrome } from '@/ui/sms/useSmsHelperPermissionsChrome';
import { useSmsHelperFeatureChrome } from '@/ui/sms/useSmsHelperFeatureChrome';
import { SmsKeywordSection } from '@/ui/sms/SmsKeywordSection';
import type { SmsKeywordChipVariant } from '@/ui/sms/SmsKeywordChips';
import { SmsPermissionCallout } from '@/ui/sms/SmsPermissionCallout';
import { SmsSyncErrorBanner } from '@/ui/sms/SmsSyncErrorBanner';
import { SmsRescanButtons } from '@/ui/sms/SmsRescanButtons';
import { SmsRescanDialog } from '@/ui/sms/SmsRescanDialog';
import { useSms } from '@/ui/sms/SmsProvider';
import { useSmsRescan } from '@/ui/sms/useSmsRescan';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import {
  getSmsHelperSettings,
  listAccounts,
  openAppDatabase,
  updateSmsHelperSettings,
  DEFAULT_SMS_KEYWORDS,
  type SmsHelperSettings,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  colors,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

type KeywordGroupKey = keyof Pick<
  SmsHelperSettings,
  | 'expense'
  | 'income'
  | 'skip'
  | 'currency'
  | 'excludeAccountNumbers'
>;

/** Declarative keyword groups — one map drives UI + defaults (DRY). */
const KEYWORD_SECTIONS: ReadonlyArray<{
  key: KeywordGroupKey;
  title: string;
  detail: string;
  variant: SmsKeywordChipVariant;
  defaultKeywords: readonly string[];
}> = [
  {
    key: 'expense',
    title: 'Expense keywords',
    detail: 'SMS containing any of these → expense guess',
    variant: 'expense',
    defaultKeywords: DEFAULT_SMS_KEYWORDS.expense,
  },
  {
    key: 'income',
    title: 'Income keywords',
    detail: 'Used only if no expense keyword matched',
    variant: 'income',
    defaultKeywords: DEFAULT_SMS_KEYWORDS.income,
  },
  {
    key: 'skip',
    title: 'Skip / ignore',
    detail: 'Never show as candidates — wraps like expense/income',
    variant: 'skip',
    defaultKeywords: DEFAULT_SMS_KEYWORDS.skip,
  },
  {
    key: 'currency',
    title: 'Currency markers',
    detail: 'Text before/after amount in SMS',
    variant: 'currency',
    defaultKeywords: DEFAULT_SMS_KEYWORDS.currency,
  },
  {
    key: 'excludeAccountNumbers',
    title: 'Exclude account numbers',
    detail: 'Optional — skip SMS mentioning these numbers',
    variant: 'skip',
    defaultKeywords: DEFAULT_SMS_KEYWORDS.excludeAccountNumbers,
  },
];

type AccountRow = {
  id: string;
  name: string;
  icon: string | null;
  type: string | null;
};

export default function SmsHelperSettingsScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const { userId } = useDataMode();
  const {
    featureAvailable,
    prepareSmsEntry,
    refreshPermission,
    refreshCatchUp,
    refreshFeatureToggles,
  } = useSms();
  const rescan = useSmsRescan();
  const [settings, setSettings] = useState<SmsHelperSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accountRows, setAccountRows] = useState<AccountRow[]>([]);
  const [accountsVersion, setAccountsVersion] = useState(0);
  const [permsRefreshToken, setPermsRefreshToken] = useState(0);
  const accent = settingsSectionAccents.intelligence;
  const { headerButton: permissionsButton, dialog: permissionsDialog } =
    useSmsHelperPermissionsChrome(permsRefreshToken);

  const openSmsAutofill = useCallback(() => {
    router.push(SMS_AUTOFILL_SETTINGS_PATH as Href);
  }, [router]);

  const featureToggles = {
    parsingEnabled: settings?.parsingEnabled ?? false,
    liveNotificationsEnabled: settings?.liveNotificationsEnabled ?? false,
  };

  const onParsingTurnedOn = useCallback(async () => {
    await refreshFeatureToggles();
    await refreshCatchUp();
  }, [refreshFeatureToggles, refreshCatchUp]);

  const onFeatureTogglesChange = useCallback(
    (next: { parsingEnabled: boolean; liveNotificationsEnabled: boolean }) => {
      setSettings((prev) => (prev ? { ...prev, ...next } : prev));
      void refreshFeatureToggles();
    },
    [refreshFeatureToggles],
  );

  const { headerButton: featureButton, dialog: featureDialog } =
    useSmsHelperFeatureChrome({
      userId,
      toggles: featureToggles,
      onTogglesChange: onFeatureTogglesChange,
      onParsingTurnedOn,
    });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="sparkles-outline"
            accessibilityLabel="SMS autofill"
            onPress={openSmsAutofill}
          />
          {featureButton}
          {permissionsButton}
        </View>
      ),
    });
  }, [navigation, featureButton, permissionsButton, openSmsAutofill]);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const [helperSettings, accounts] = await Promise.all([
        getSmsHelperSettings(db, userId),
        listAccounts(db, userId),
      ]);
      setSettings(helperSettings);
      setAccountRows(
        accounts.map((account) => ({
          id: account.id,
          name: account.name,
          icon: account.icon,
          type: account.type,
        })),
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      prepareSmsEntry();
      void refreshPermission();
      void load();
      setPermsRefreshToken((n) => n + 1);
    }, [prepareSmsEntry, refreshPermission, load]),
  );

  async function persistSettings(next: SmsHelperSettings) {
    if (!userId) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      const saved = await updateSmsHelperSettings(db, userId, {
        expense: next.expense,
        income: next.income,
        skip: next.skip,
        currency: next.currency,
        excludeAccountNumbers: next.excludeAccountNumbers,
      });
      setSettings(saved);
      await refreshCatchUp();
    } finally {
      setSaving(false);
    }
  }

  function patchGroup(key: KeywordGroupKey, value: string[]) {
    if (!settings) return;
    const next = { ...settings, [key]: value };
    setSettings(next);
    void persistSettings(next);
  }

  if (!featureAvailable) {
    return null;
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      {featureDialog}
      {permissionsDialog}
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <SmsPermissionCallout />
        <SmsSyncErrorBanner />

        <View style={styles.hint}>
          <Text style={styles.hintText}>
            Each group has <Text style={styles.hintStrong}>↻</Text> (reset to
            defaults) and <Text style={styles.hintStrong}>+</Text> on the title
            row. Chips wrap inside the well; tap{' '}
            <Text style={styles.hintStrong}>×</Text> to remove.
          </Text>
        </View>

        {loading || !settings ? (
          <LoadingSpinner style={styles.loader} />
        ) : (
          <>
            {KEYWORD_SECTIONS.map((section) => (
              <Fragment key={section.key}>
                <SmsKeywordSection
                  title={section.title}
                  detail={section.detail}
                  keywords={settings[section.key]}
                  defaultKeywords={section.defaultKeywords}
                  variant={section.variant}
                  onChange={(value) => patchGroup(section.key, value)}
                />
                {/* Date formats sit after currency markers (product order). */}
                {section.key === 'currency' ? <SmsDateFormatsSection /> : null}
              </Fragment>
            ))}

            <Text style={[styles.sectionLabel, { color: accent.solid }]}>
              Account keywords
            </Text>
            {accountRows.length === 0 ? (
              <Text style={styles.accountsEmpty}>
                Add accounts in Settings → Masters → Accounts, then set match
                keywords here.
              </Text>
            ) : (
              accountRows.map((row) => (
                <SmsAccountKeywordEditor
                  key={`${row.id}-${accountsVersion}`}
                  userId={userId!}
                  accountId={row.id}
                  accountName={row.name}
                  accountIcon={row.icon}
                  accountType={row.type}
                  onKeywordsPersisted={refreshCatchUp}
                  onChanged={() => {
                    setAccountsVersion((v) => v + 1);
                  }}
                />
              ))
            )}

            <SmsRescanButtons
              disabled={rescan.rescanDisabled}
              scanning={rescan.syncing}
              onSoftPress={rescan.openSoft}
              onHardPress={rescan.openHard}
            />
            {saving ? (
              <Text style={styles.savingHint}>Saving keywords…</Text>
            ) : null}
          </>
        )}
      </KeyboardAwareScroll>
      {/* Outside KeyboardAwareScroll so the confirm portal is never nested under it. */}
      <SmsRescanDialog
        kind={rescan.kind}
        lastSyncAt={rescan.lastSmsSyncAt}
        dateDisplayFormat={rescan.dateDisplayFormat}
        timeDisplayFormat={rescan.timeDisplayFormat}
        loading={rescan.syncing}
        onCancel={rescan.close}
        onConfirm={() => void rescan.confirm()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /**
   * No horizontal pad — `Screen` already applies
   * `layout.screenHorizontalPadding` (12px).
   */
  content: {
    paddingTop: space[4],
    paddingBottom: space[32],
  },
  hint: {
    marginBottom: space[14],
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  hintText: {
    ...smsHelperText.body,
  },
  hintStrong: {
    ...smsHelperText.bodyStrong,
  },
  loader: {
    marginTop: space[24],
  },
  sectionLabel: {
    ...smsHelperText.sectionLabel,
    marginTop: space[4],
    marginBottom: space[8],
    marginLeft: space[4],
  },
  accountsEmpty: {
    ...smsHelperText.body,
    marginBottom: space[16],
    paddingHorizontal: space[4],
  },
  savingHint: {
    ...smsHelperText.body,
    textAlign: 'center',
    marginTop: space[8],
    color: colors.textMuted,
  },
});
