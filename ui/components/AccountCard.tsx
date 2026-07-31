import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { Account } from '@/storage/local';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

/** Display label for type name or blank. */
export function formatAccountTypeLabel(type: string | null): string {
  return type?.trim() ? type : 'No type';
}

function formatDateLabel(
  iso: string | null | undefined,
  dateDisplayFormat: DateDisplayFormat,
  empty = '—',
): string {
  if (!iso) return empty;
  try {
    return formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday: false });
  } catch {
    return iso;
  }
}

type AccountCardProps = {
  account: Account;
  /** Current balance minor units (opening when no txs). */
  balanceMinor: number;
  currencySymbol: string;
  dateDisplayFormat?: DateDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  onPress: () => void;
  /**
   * `list` — manage / settings row.
   * `home` — richer card with period I/E/T slots (zeros until ticket 08).
   */
  variant?: 'list' | 'home';
  /**
   * When false, hide type label (manage screen groups by type already).
   * Default true.
   */
  showType?: boolean;
  /**
   * ISO date of last transaction (Home). Null / missing → “No transactions”.
   */
  lastTransactionDate?: string | null;
};

/**
 * Border lives on an inner View — Android often drops borders drawn on
 * Pressable (same fix as HeaderIconButton ring).
 */
export function AccountCard({
  account,
  balanceMinor,
  currencySymbol,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onPress,
  variant = 'list',
  showType = true,
  lastTransactionDate = null,
}: AccountCardProps) {
  const asOfLabel = (() => {
    try {
      return formatIsoForDisplay(account.openingAsOfDate, dateDisplayFormat, {
        withWeekday: false,
      });
    } catch {
      return account.openingAsOfDate;
    }
  })();

  const typeLabel = formatAccountTypeLabel(account.type);
  const emoji = resolveAccountEmoji(account.icon, account.type);
  const balanceHint = account.isCreditCard ? 'Outstanding' : 'Balance';
  const a11yType = showType ? `, ${typeLabel}` : '';
  const lastTxnLabel = lastTransactionDate
    ? formatDateLabel(lastTransactionDate, dateDisplayFormat)
    : 'No transactions';
  /** Full well tint — subtle green / red by balance sign (zero stays neutral). */
  const balanceWellTone =
    balanceMinor > 0
      ? styles.balanceWellPositive
      : balanceMinor < 0
        ? styles.balanceWellNegative
        : null;

  if (variant === 'home') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${account.name}${a11yType}`}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.identity}>
              <EmojiIcon emoji={emoji} size="sm" />
              <View style={styles.identityText}>
                {showType ? (
                  <Text style={styles.typeLabel} numberOfLines={1}>
                    {typeLabel}
                  </Text>
                ) : null}
                <Text style={[styles.name, styles.nameHome]} numberOfLines={1}>
                  {account.name}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </View>

          <View style={styles.metrics}>
            <View style={styles.metricRow}>
              <View style={styles.metricWellStart}>
                <Text style={styles.metricKey}>Last txn</Text>
                <Text style={styles.metricVal} numberOfLines={1}>
                  {lastTxnLabel}
                </Text>
              </View>
              <View style={[styles.metricWellStart, balanceWellTone]}>
                <Text style={styles.metricKey}>{balanceHint}</Text>
                <MoneyText
                  minor={balanceMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="md"
                  numberOfLines={1}
                  style={styles.balanceAmount}
                />
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatCell
                label="Income"
                amountMinor={0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                tone="positive"
              />
              <StatCell
                label="Expense"
                amountMinor={0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                tone="negative"
              />
              <StatCell
                label="Transfer"
                amountMinor={0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                tone="neutral"
              />
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}${a11yType}, ${balanceHint}`}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.identity}>
            <EmojiIcon emoji={emoji} size="sm" />
            <View style={styles.identityText}>
              {showType ? (
                <Text style={styles.typeLabel} numberOfLines={1}>
                  {typeLabel}
                </Text>
              ) : null}
              <Text style={styles.name} numberOfLines={1}>
                {account.name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                As of {asOfLabel}
              </Text>
            </View>
          </View>
          <View style={styles.listTrail}>
            <View style={styles.balanceBlock}>
              <Text style={styles.balanceHint}>{balanceHint}</Text>
              <MoneyText
                minor={balanceMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
              />
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
              style={styles.chevron}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function StatCell({
  label,
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
  tone,
}: {
  label: string;
  amountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  tone: 'positive' | 'negative' | 'neutral';
}) {
  const color =
    tone === 'positive'
      ? colors.moneyPositive
      : tone === 'negative'
        ? colors.moneyNegative
        : colors.moneyNeutral;
  const formatted = formatMoneyMinor(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );

  return (
    <View style={styles.metricWell}>
      <Text style={styles.metricKey}>{label}</Text>
      <Text
        style={[styles.statValue, { color }]}
        numberOfLines={1}
        // Phone thirds are narrow — scale down big crores instead of clipping.
        adjustsFontSizeToFit
        minimumFontScale={0.55}
      >
        {formatted.text}
      </Text>
      <Text style={styles.statCount}>0 txns</Text>
    </View>
  );
}

/** @deprecated Use formatAccountTypeLabel — types are free-text names now. */
export const TYPE_LABELS: Record<string, string> = {
  Bank: 'Bank',
  'Credit card': 'Credit card',
  Cash: 'Cash',
  Wallet: 'Wallet',
  bank: 'Bank',
  credit_card: 'Credit card',
  cash: 'Cash',
  wallet: 'Wallet',
};

/** Name was 18; +15% ≈ 21. */
const NAME_SIZE = 21;
const NAME_LINE = 28;

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
  },
  /**
   * Full card chrome on a View (not Pressable) so Android draws the stroke
   * on all four sides — same approach as Settings → Accounts rows.
   * Compact padding so more accounts fit on Home.
   */
  card: {
    gap: space[6],
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    flex: 1,
    minWidth: 0,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
  },
  typeLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  /** List variant: title above “As of …” subtext (15 / 12). */
  name: {
    ...textStyles.titleAboveSubtext,
    marginTop: space[0],
    fontFamily: fonts.bold,
    letterSpacing: -0.2,
    lineHeight: 20,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  /** Home card: larger identity name (no subtext under the name). */
  nameHome: {
    fontSize: NAME_SIZE,
    lineHeight: NAME_LINE,
  },
  meta: {
    ...textStyles.subtext,
    marginTop: space[2],
  },
  listTrail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    flexShrink: 0,
    maxWidth: '46%',
  },
  balanceBlock: {
    alignItems: 'flex-end',
    minWidth: 0,
    flexShrink: 1,
  },
  balanceHint: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: space[2],
  },
  chevron: {
    flexShrink: 0,
    marginTop: space[2],
  },
  metrics: {
    gap: space[6],
  },
  metricRow: {
    flexDirection: 'row',
    gap: space[6],
  },
  statsRow: {
    flexDirection: 'row',
    gap: space[6],
  },
  metricWellStart: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[6],
    paddingHorizontal: space[8],
  },
  /** Balance well fill — soft tint over the full box (tokens §28). */
  balanceWellPositive: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(61, 222, 122, 0.35)',
  },
  balanceWellNegative: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(255, 122, 138, 0.35)',
  },
  metricWell: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[6],
    paddingHorizontal: space[6],
    alignItems: 'center',
  },
  metricKey: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: space[0],
  },
  metricVal: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  /** Full width so adjustsFontSizeToFit knows the cell bounds. */
  balanceAmount: {
    width: '100%',
    maxWidth: '100%',
  },
  statValue: {
    alignSelf: 'stretch',
    width: '100%',
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  statCount: {
    marginTop: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
});
