import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  AMOUNT_DISPLAY_FORMAT_LABELS,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import { listAccountTypes, openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppHeader } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

const SAMPLE_ISO = '2026-01-05';

export default function SettingsScreen() {
  const router = useRouter();
  const { mode, userId } = useDataMode();
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [typeSummary, setTypeSummary] = useState('—');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const db = await openAppDatabase();
      const [profile, types] = await Promise.all([
        getUserProfile(db, userId),
        listAccountTypes(db, userId),
      ]);
      if (profile) {
        setDateFormat(profile.dateDisplayFormat);
        setAmountFormat(profile.amountDisplayFormat);
      }
      const n = types.length;
      setTypeSummary(n === 1 ? '1 type' : `${n} types`);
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
  const amountSummary = AMOUNT_DISPLAY_FORMAT_LABELS[amountFormat].title;

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <AppHeader title="Settings" />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.groupLabel}>Data</Text>
          <View style={styles.group}>
            <SettingsRow
              icon="cloud-offline-outline"
              title="Storage mode"
              value={modeLabel}
              detail={modeDetail}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="cash-outline"
              title="Currency"
              value="₹ · INR"
              detail="Default for Phase A. Editable with home period later."
            />
          </View>

          <Text style={styles.groupLabel}>Display</Text>
          <View style={styles.group}>
            <SettingsTile
              icon="calendar-outline"
              title="Date format"
              value={dateFormat}
              detail={`Example: ${dateSample}`}
              onPress={() => router.push('/settings/date-format' as Href)}
            />
            <View style={styles.divider} />
            <SettingsTile
              icon="calculator-outline"
              title="Amount format"
              value={amountSummary}
              detail="How money appears and is typed"
              onPress={() => router.push('/settings/amount-format' as Href)}
            />
          </View>

          <Text style={styles.groupLabel}>Accounts</Text>
          <View style={styles.group}>
            <SettingsTile
              icon="pricetags-outline"
              title="Account types"
              value={typeSummary}
              detail="Add, rename, delete types and set list order"
              onPress={() =>
                router.push('/settings/account-types' as Href)
              }
            />
          </View>

          <Text style={styles.groupLabel}>Coming soon</Text>
          <View style={styles.group}>
            <SettingsRow
              icon="calendar-outline"
              title="Financial year"
              value="Apr start"
              detail="FY start month and home period controls."
              muted
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="lock-closed-outline"
              title="App PIN"
              value="Off"
              detail="Optional local PIN for privacy."
              muted
            />
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

function SettingsRow({
  icon,
  title,
  value,
  detail,
  muted,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
  detail: string;
  muted?: boolean;
}) {
  return (
    <View style={[styles.row, muted && styles.rowMuted]}>
      <View style={styles.iconWell}>
        <Ionicons
          name={icon}
          size={18}
          color={muted ? colors.textMuted : colors.primaryBright}
        />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.rowTitle}>{title}</Text>
          <Text style={styles.rowValue}>{value}</Text>
        </View>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
    </View>
  );
}

/** Drill-in tile (PRD §12.10) — title + summary + chevron; full list lives on detail. */
function SettingsTile({
  icon,
  title,
  value,
  detail,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.tilePressed]}
    >
      <View style={styles.iconWell}>
        <Ionicons name={icon} size={18} color={colors.primaryBright} />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.rowTitle}>{title}</Text>
          <View style={styles.tileTrailing}>
            <Text style={styles.rowValue}>{value}</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </View>
        </View>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingBottom: space[24],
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
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    marginBottom: space[20],
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: space[12],
    padding: space[14],
  },
  rowMuted: {
    opacity: 0.72,
  },
  iconWell: {
    width: space[36],
    height: space[36],
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  rowValue: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
  rowDetail: {
    marginTop: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginLeft: space[14] + space[36] + space[12],
  },
  tilePressed: {
    opacity: 0.9,
  },
  tileTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
});
