import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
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
  AMOUNT_DISPLAY_FORMAT_LABELS,
  TIME_DISPLAY_FORMAT_LABELS,
} from '@/ui/presentation';
import {
  getMasterScopeMap,
  listAccounts,
  listAccountTypes,
  listCashbackRates,
  listCategories,
  listPayees,
  listPaymentModes,
  listTags,
  openAppDatabase,
  type MasterScope,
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
  const [typeSummary, setTypeSummary] = useState('—');
  const [accountSummary, setAccountSummary] = useState('—');
  const [categorySummary, setCategorySummary] = useState('—');
  const [modeSummary, setModeSummary] = useState('—');
  const [tagSummary, setTagSummary] = useState('—');
  const [payeeSummary, setPayeeSummary] = useState('—');
  const [cashbackSummary, setCashbackSummary] = useState('—');
  const [scopeSummary, setScopeSummary] = useState('—');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const db = await openAppDatabase();
      const [
        profile,
        types,
        accounts,
        categories,
        modes,
        tags,
        payees,
        cashbackRates,
        scopes,
      ] = await Promise.all([
        getUserProfile(db, userId),
        listAccountTypes(db, userId),
        listAccounts(db, userId),
        listCategories(db, userId),
        listPaymentModes(db, userId),
        listTags(db, userId),
        listPayees(db, userId),
        listCashbackRates(db, userId),
        getMasterScopeMap(db, userId),
      ]);
      if (profile) {
        setDateFormat(profile.dateDisplayFormat);
        setTimeFormat(profile.timeDisplayFormat);
        setAmountFormat(profile.amountDisplayFormat);
      }
      setTypeSummary(countLabel(types.length, 'type', 'types'));
      setAccountSummary(countLabel(accounts.length, 'account', 'accounts'));
      setCategorySummary(
        countLabel(categories.length, 'category', 'categories'),
      );
      setModeSummary(countLabel(modes.length, 'mode', 'modes'));
      setTagSummary(countLabel(tags.length, 'tag', 'tags'));
      setPayeeSummary(countLabel(payees.length, 'payee', 'payees'));
      setCashbackSummary(
        countLabel(cashbackRates.length, 'rate', 'rates'),
      );
      const individualCount = (
        Object.values(scopes) as MasterScope[]
      ).filter((s) => s === 'individual').length;
      setScopeSummary(
        individualCount === 0
          ? 'All Global'
          : individualCount === 6
            ? 'All Individual'
            : `${individualCount} Individual`,
      );
    } finally {
      setLoading(false);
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

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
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
              value="₹ · INR"
              detail="Default for Phase A. Editable with home period later."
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
              value={`${dateFormat} · ${timeLabel}`}
              detail={`Example: ${dateSample} · ${timeSample}`}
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
          </SettingsGroup>

          <SettingsGroup
            label="Masters"
            accent={settingsSectionAccents.masters}
          >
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
              onPress={() => router.push('/settings/categories' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="card-outline"
              title="Payment modes"
              value={modeSummary}
              detail="UPI, Cash, Card, and custom modes"
              onPress={() => router.push('/settings/payment-modes' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="bookmark-outline"
              title="Tags"
              value={tagSummary}
              detail="Multi-select labels for transactions"
              onPress={() => router.push('/settings/tags' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="person-outline"
              title="Payees"
              value={payeeSummary}
              detail="People and businesses you pay or receive from"
              onPress={() => router.push('/settings/payees' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              iconText="%"
              title="Cashback rates"
              value={cashbackSummary}
              detail="Quick-pick percentages on expense and income"
              onPress={() => router.push('/settings/cashback-rates' as Href)}
            />
            <View style={styles.divider} />
            <SettingsRow
              accent={settingsSectionAccents.masters}
              icon="git-branch-outline"
              title="Master scope"
              value={scopeSummary}
              detail="Global vs Individual list for each master type"
              onPress={() => router.push('/settings/master-scope' as Href)}
            />
          </SettingsGroup>

          <SettingsGroup
            label="Coming soon"
            accent={settingsSectionAccents.soon}
          >
            <SettingsRow
              accent={settingsSectionAccents.soon}
              icon="calendar-outline"
              title="Financial year"
              value="Apr start"
              detail="FY start month and home period controls."
              muted
            />
            <View style={styles.divider} />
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
      )}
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
 *           detail text
 */
function SettingsRow({
  accent,
  icon,
  iconText,
  title,
  value,
  detail,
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
  muted?: boolean;
  onPress?: () => void;
}) {
  const iconColor = muted ? colors.textMuted : accent.solid;
  const navigable = typeof onPress === 'function';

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
          <Text
            style={[styles.rowTitle, muted && styles.rowTitleMuted]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text
            style={[styles.rowValue, muted && styles.rowValueMuted]}
            numberOfLines={1}
          >
            {value}
          </Text>
          {navigable ? (
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.textMuted}
              style={styles.rowChevron}
            />
          ) : null}
        </View>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
    </View>
  );

  if (navigable) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${value}`}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  rowTitle: {
    ...textStyles.titleAboveSubtext,
    flex: 1,
    minWidth: 0,
    lineHeight: 20,
  },
  rowTitleMuted: {
    color: colors.textSoft,
  },
  rowValue: {
    flexShrink: 1,
    maxWidth: '42%',
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 20,
    color: colors.textSoft,
    textAlign: 'right',
  },
  rowValueMuted: {
    color: colors.textMuted,
  },
  rowChevron: {
    flexShrink: 0,
    marginLeft: -space[2],
  },
  rowDetail: {
    ...textStyles.subtext,
    marginTop: space[4],
    lineHeight: 18,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    alignSelf: 'stretch',
  },
});
