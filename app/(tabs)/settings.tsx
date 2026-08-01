import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  DEFAULT_TIME_DISPLAY_FORMAT,
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  MASTER_SCOPE_SWITCH_TYPES,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  AMOUNT_DISPLAY_FORMAT_LABELS,
  fyStartMonthLabel,
  TIME_DISPLAY_FORMAT_LABELS,
} from '@/ui/presentation';
import {
  countMasterRows,
  getMasterScopeMap,
  listAccounts,
  listAccountTypes,
  openAppDatabase,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppHeader } from '@/ui/components/AppHeader';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import {
  SettingsDivider,
  SettingsGroup,
  SettingsRow,
} from '@/ui/components/SettingsList';
import { settingsSectionAccents } from '@/ui/theme/tokens';

const SAMPLE_ISO = '2026-01-05';
const SAMPLE_HM = '14:30';

function countLabel(n: number, singular: string, plural: string): string {
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}

/**
 * Global → item count. Account-wise → empty (pill shows scope; no rolled-up total).
 */
function scopedMasterValue(
  scope: MasterScope | undefined,
  count: number,
  singular: string,
  plural: string,
): string {
  if (scope === 'account_wise') return '';
  return countLabel(count, singular, plural);
}

export default function SettingsScreen() {
  const router = useRouter();
  const { mode, userId } = useDataMode();
  const tabBarScrollPad = useTabBarScrollPadding();
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [timeFormat, setTimeFormat] = useState<TimeDisplayFormat>(
    DEFAULT_TIME_DISPLAY_FORMAT,
  );
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [currencySummary, setCurrencySummary] = useState('₹ · INR');
  const [fySummary, setFySummary] = useState(
    fyStartMonthLabel(DEFAULT_FY_START_MONTH),
  );
  const [typeSummary, setTypeSummary] = useState('—');
  const [accountSummary, setAccountSummary] = useState('—');
  const [categorySummary, setCategorySummary] = useState('—');
  const [modeSummary, setModeSummary] = useState('—');
  const [tagSummary, setTagSummary] = useState('—');
  const [payeeSummary, setPayeeSummary] = useState('—');
  const [cashbackSummary, setCashbackSummary] = useState('—');
  const [scopeSummary, setScopeSummary] = useState('—');
  const [masterScopes, setMasterScopes] = useState<Record<
    MasterType,
    MasterScope
  > | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const db = await openAppDatabase();
      const [profile, types, accounts, scopes] = await Promise.all([
        getUserProfile(db, userId),
        listAccountTypes(db, userId),
        listAccounts(db, userId),
        getMasterScopeMap(db, userId),
      ]);
      // Only count global lists — Account-wise masters show a label, not a total.
      const countIfGlobal = (type: MasterType) =>
        scopes[type] === 'account_wise'
          ? Promise.resolve(0)
          : countMasterRows(db, userId, type);

      const [categoryCount, modeCount, tagCount, payeeCount, cashbackCount] =
        await Promise.all([
          countIfGlobal('category'),
          countIfGlobal('payment_mode'),
          countIfGlobal('tag'),
          countIfGlobal('payee'),
          countIfGlobal('cashback_rate'),
        ]);
      if (profile) {
        setDateFormat(profile.dateDisplayFormat);
        setTimeFormat(profile.timeDisplayFormat);
        setAmountFormat(profile.amountDisplayFormat);
        setCurrencySummary(
          `${profile.currencySymbol} · ${profile.currencyCode}`,
        );
        setFySummary(fyStartMonthLabel(profile.fyStartMonth));
      }
      setMasterScopes(scopes);
      setTypeSummary(countLabel(types.length, 'type', 'types'));
      setAccountSummary(countLabel(accounts.length, 'account', 'accounts'));
      setCategorySummary(
        scopedMasterValue(
          scopes.category,
          categoryCount,
          'category',
          'categories',
        ),
      );
      setModeSummary(
        scopedMasterValue(scopes.payment_mode, modeCount, 'mode', 'modes'),
      );
      setTagSummary(scopedMasterValue(scopes.tag, tagCount, 'tag', 'tags'));
      setPayeeSummary(
        scopedMasterValue(scopes.payee, payeeCount, 'payee', 'payees'),
      );
      setCashbackSummary(
        scopedMasterValue(
          scopes.cashback_rate,
          cashbackCount,
          'rate',
          'rates',
        ),
      );
      // Five product switches (category+subcategory share one).
      const allAccountWise = MASTER_SCOPE_SWITCH_TYPES.filter(
        (t) => scopes[t] === 'account_wise',
      ).length;
      setScopeSummary(
        allAccountWise === 0
          ? 'All Global'
          : allAccountWise === MASTER_SCOPE_SWITCH_TYPES.length
            ? 'All Account-wise'
            : `${allAccountWise} Account-wise`,
      );
    } catch {
      // Keep last painted summaries — blanking the shell mid-fade is worse.
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const modeLabel =
    mode === 'online' ? 'Online' : mode === 'offline' ? 'Offline' : '—';
  const modeDetail =
    mode === 'online'
      ? 'Cloud account wiring lands in a later release. Mode stays fixed after setup.'
      : 'All data stays on this device. Excel backup is the safety net.';

  const dateSample = formatIsoForDisplay(SAMPLE_ISO, dateFormat, {
    withWeekday: false,
  });
  const timeSample = formatHmForDisplay(SAMPLE_HM, timeFormat);
  const timeLabel = TIME_DISPLAY_FORMAT_LABELS[timeFormat].title;
  const amountSummary = AMOUNT_DISPLAY_FORMAT_LABELS[amountFormat].title;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Settings" />

      {/* Shell always visible — spinner→list mid-fade caused Settings jitter. */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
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
            onPress={() => router.push('/settings/backup-restore' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup label="Display" accent={settingsSectionAccents.display}>
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="cash-outline"
            title="Currency"
            value={currencySummary}
            detail="Symbol on money labels (does not rewrite amounts)"
            onPress={() => router.push('/settings/currency' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calendar-outline"
            title="Date & time format"
            value={dateFormat}
            detail={`Example: ${dateSample} · ${timeSample}`}
            detailValue={timeLabel}
            onPress={() => router.push('/settings/date-format' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calculator-outline"
            title="Amount format"
            value={amountSummary}
            detail="How money appears and is typed"
            onPress={() => router.push('/settings/amount-format' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.display}
            icon="calendar-number-outline"
            title="Financial year"
            value={`${fySummary} start`}
            detail="Start month for Current financial year on Home"
            onPress={() => router.push('/settings/financial-year' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup label="Masters" accent={settingsSectionAccents.masters}>
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="git-branch-outline"
            title="Master scope"
            value={scopeSummary}
            detail="Global vs Account-wise list for each master type"
            onPress={() => router.push('/settings/master-scope' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="wallet-outline"
            title="Accounts"
            value={accountSummary}
            detail="Add accounts and drag to set Home order"
            onPress={() => router.push('/settings/accounts' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="pricetags-outline"
            title="Account types"
            value={typeSummary}
            detail="Add, rename, delete types and set list order"
            onPress={() => router.push('/settings/account-types' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="grid-outline"
            title="Categories"
            value={categorySummary}
            detail="Income/expense lists, Others, subcategories"
            scope={masterScopes?.category}
            onPress={() => router.push('/settings/categories' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="card-outline"
            title="Payment modes"
            value={modeSummary}
            detail="UPI, Cash, Card, and custom modes"
            scope={masterScopes?.payment_mode}
            onPress={() => router.push('/settings/payment-modes' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="bookmark-outline"
            title="Tags"
            value={tagSummary}
            detail="Multi-select labels for transactions"
            scope={masterScopes?.tag}
            onPress={() => router.push('/settings/tags' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            icon="person-outline"
            title="Payees"
            value={payeeSummary}
            detail="People and businesses you pay or receive from"
            scope={masterScopes?.payee}
            onPress={() => router.push('/settings/payees' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={settingsSectionAccents.masters}
            iconText="%"
            title="Cashback rates"
            value={cashbackSummary}
            detail="Quick-pick percentages on expense and income"
            scope={masterScopes?.cashback_rate}
            onPress={() => router.push('/settings/cashback-rates' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup
          label="Coming soon"
          accent={settingsSectionAccents.soon}
        >
          <SettingsRow
            accent={settingsSectionAccents.soon}
            icon="lock-closed-outline"
            title="App PIN"
            value="Off"
            detail="Optional local PIN for privacy."
            muted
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
});
