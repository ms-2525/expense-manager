import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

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
  masterScopeUiLabel,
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
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import {
  colors,
  fonts,
  fontSize,
  radii,
  settingsSectionAccents,
  space,
  textStyles,
  type SettingsSectionAccent,
} from '@/ui/theme/tokens';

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
        <SettingsGroup
          label="Data"
          accent={settingsSectionAccents.data}
        >
            <SettingsRow
              accent={settingsSectionAccents.data}
              icon="cloud-offline-outline"
              title="Storage mode"
              value={modeLabel}
              detail={modeDetail}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.data}
              icon="cash-outline"
              title="Currency"
              value={currencySummary}
              detail="Symbol on money labels (does not rewrite amounts)"
              onPress={() => router.push('/settings/currency' as Href)}
            />
          </SettingsGroup>

          <SettingsGroup
            label="Display"
            accent={settingsSectionAccents.display}
          >
            <SettingsRow
              accent={settingsSectionAccents.display}
              icon="calendar-outline"
              title="Date & time format"
              value={dateFormat}
              detail={`Example: ${dateSample} · ${timeSample}`}
              detailValue={timeLabel}
              onPress={() => router.push('/settings/date-format' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.display}
              icon="calculator-outline"
              title="Amount format"
              value={amountSummary}
              detail="How money appears and is typed"
              onPress={() => router.push('/settings/amount-format' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.display}
              icon="calendar-number-outline"
              title="Financial year"
              value={`${fySummary} start`}
              detail="Start month for Current financial year on Home"
              onPress={() => router.push('/settings/financial-year' as Href)}
            />
          </SettingsGroup>

          <SettingsGroup
            label="Masters"
            accent={settingsSectionAccents.masters}
          >
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="git-branch-outline"
              title="Master scope"
              value={scopeSummary}
              detail="Global vs Account-wise list for each master type"
              onPress={() => router.push('/settings/master-scope' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="wallet-outline"
              title="Accounts"
              value={accountSummary}
              detail="Add accounts and drag to set Home order"
              onPress={() => router.push('/settings/accounts' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="pricetags-outline"
              title="Account types"
              value={typeSummary}
              detail="Add, rename, delete types and set list order"
              onPress={() => router.push('/settings/account-types' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="grid-outline"
              title="Categories"
              value={categorySummary}
              detail="Income/expense lists, Others, subcategories"
              scope={masterScopes?.category}
              onPress={() => router.push('/settings/categories' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="card-outline"
              title="Payment modes"
              value={modeSummary}
              detail="UPI, Cash, Card, and custom modes"
              scope={masterScopes?.payment_mode}
              onPress={() => router.push('/settings/payment-modes' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="bookmark-outline"
              title="Tags"
              value={tagSummary}
              detail="Multi-select labels for transactions"
              scope={masterScopes?.tag}
              onPress={() => router.push('/settings/tags' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="person-outline"
              title="Payees"
              value={payeeSummary}
              detail="People and businesses you pay or receive from"
              scope={masterScopes?.payee}
              onPress={() => router.push('/settings/payees' as Href)}
            />
            <View style={styles.divider} />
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

function SettingsGroup({
  label,
  accent,
  children,
}: {
  label: string;
  accent: SettingsSectionAccent;
  children: ReactNode;
}) {
  return (
    <>
      <Text style={[styles.groupLabel, { color: accent.solid }]}>{label}</Text>
      <GradientSurface
        variant="surface"
        style={[styles.group, { borderColor: accent.border }]}
      >
        {/* Soft left wash of the section accent (Copilot chip energy, subdued). */}
        <View
          pointerEvents="none"
          style={[styles.groupAccentWash, { backgroundColor: accent.soft }]}
        />
        {children}
      </GradientSurface>
    </>
  );
}

/**
 * Settings list row — identical chrome for every section (Data / Display / …).
 *
 *   [icon]  Title                    value [›]
 *           detail text         detailValue
 *
 * Optional `scope` renders a Global / Account-wise pill right after the title
 * (left cluster — not before the trailing count).
 */
function SettingsRow({
  accent,
  icon,
  iconText,
  title,
  value,
  detail,
  detailValue,
  scope,
  muted,
  onPress,
}: {
  accent: SettingsSectionAccent;
  /** Ionicons glyph — omit when using `iconText`. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Literal mark in the icon well (e.g. `%` for cashback). */
  iconText?: string;
  title: string;
  value: string;
  detail: string;
  /** Optional trailing value on the same line as detail (e.g. time format). */
  detailValue?: string;
  /** When set, shows a Global / Account-wise indicator pill after the title. */
  scope?: MasterScope;
  muted?: boolean;
  onPress?: () => void;
}) {
  const iconColor = muted ? colors.textMuted : accent.solid;
  const navigable = typeof onPress === 'function';
  const isAccountWise = scope === 'account_wise';
  const scopeLabel = scope != null ? masterScopeUiLabel(scope) : null;
  const a11yValue = [
    value,
    detailValue,
    scopeLabel,
  ]
    .filter(Boolean)
    .join(', ');

  const content = (
    <View style={[styles.row, muted && styles.rowMuted]}>
      <View
        style={[
          styles.iconWell,
          {
            backgroundColor: muted ? colors.surfaceHighlight : accent.soft,
            borderColor: muted ? colors.strokeStrong : accent.border,
          },
        ]}
      >
        {iconText ? (
          <Text style={[styles.iconText, { color: iconColor }]}>{iconText}</Text>
        ) : icon ? (
          <Ionicons name={icon} size={18} color={iconColor} />
        ) : null}
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <View style={styles.rowTitleCluster}>
            <Text
              style={[styles.rowTitle, muted && styles.rowTitleMuted]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {scopeLabel ? (
              <View
                style={[
                  styles.scopePill,
                  isAccountWise
                    ? styles.scopePillAccountWise
                    : styles.scopePillGlobal,
                ]}
              >
                <Text
                  style={[
                    styles.scopePillText,
                    isAccountWise
                      ? styles.scopePillTextAccountWise
                      : styles.scopePillTextGlobal,
                  ]}
                  numberOfLines={1}
                >
                  {scopeLabel}
                </Text>
              </View>
            ) : null}
          </View>
          {value ? (
            <Text
              style={[styles.rowValue, muted && styles.rowValueMuted]}
              numberOfLines={1}
            >
              {value}
            </Text>
          ) : null}
          {navigable ? (
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.textMuted}
              style={styles.rowChevron}
            />
          ) : null}
        </View>
        <View style={styles.rowDetailRow}>
          <Text style={styles.rowDetail}>{detail}</Text>
          {detailValue ? (
            <Text
              style={[styles.rowDetailValue, muted && styles.rowValueMuted]}
              numberOfLines={1}
            >
              {detailValue}
            </Text>
          ) : null}
          {/* Match chevron column so detailValue right-aligns with `value` above. */}
          {navigable ? <View style={styles.rowChevronSpacer} /> : null}
        </View>
      </View>
    </View>
  );

  if (navigable) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${a11yValue}`}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.rowPressed}
      >
        {content}
      </AppPressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  groupLabel: {
    marginTop: space[8],
    marginBottom: space[8],
    marginLeft: space[4],
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    marginBottom: space[20],
    position: 'relative',
  },
  groupAccentWash: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[12],
    paddingVertical: space[14],
    paddingHorizontal: space[14],
  },
  rowMuted: {
    opacity: 0.72,
  },
  rowPressed: {
    opacity: 0.9,
  },
  iconWell: {
    width: space[36],
    height: space[36],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: space[2],
  },
  iconText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    lineHeight: 22,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: space[20],
  },
  /** Title + optional scope pill sit together on the left (pill after name). */
  rowTitleCluster: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  rowTitle: {
    ...textStyles.titleAboveSubtext,
    flexShrink: 1,
    minWidth: 0,
    lineHeight: 20,
  },
  rowTitleMuted: {
    color: colors.textSoft,
  },
  rowValue: {
    flexShrink: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 20,
    color: colors.textSoft,
    textAlign: 'right',
  },
  rowValueMuted: {
    color: colors.textMuted,
  },
  scopePill: {
    flexShrink: 0,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: space[8],
    paddingVertical: 2,
  },
  scopePillGlobal: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.35)',
  },
  scopePillAccountWise: {
    backgroundColor: colors.accentOrangeSoft,
    borderColor: 'rgba(246, 128, 2, 0.4)',
  },
  scopePillText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    lineHeight: 14,
  },
  scopePillTextGlobal: {
    color: colors.primaryBright,
  },
  scopePillTextAccountWise: {
    color: colors.accentOrange,
  },
  rowChevron: {
    flexShrink: 0,
    marginLeft: -space[2],
  },
  /** Same footprint as the › chevron so secondary value shares its right edge. */
  rowChevronSpacer: {
    width: 16,
    flexShrink: 0,
    marginLeft: -space[2],
  },
  rowDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginTop: space[4],
    minHeight: 18,
  },
  rowDetail: {
    ...textStyles.subtext,
    flex: 1,
    minWidth: 0,
    lineHeight: 18,
  },
  rowDetailValue: {
    flexShrink: 1,
    maxWidth: '42%',
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 18,
    color: colors.textSoft,
    textAlign: 'right',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    alignSelf: 'stretch',
  },
});
