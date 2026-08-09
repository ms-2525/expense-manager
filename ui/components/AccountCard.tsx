import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { Account } from '@/storage/local';
import {
  periodFlowLabelColor,
  signedCashFlowAmountDisplay,
  type PeriodFlowBucket,
} from '@/ui/presentation';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { CreditCardBadge } from '@/ui/components/CreditCardBadge';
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

/**
 * Profile date format + weekday (` · Mon`) — same as domain default
 * (`formatIsoForDisplay`). No second date formatter.
 */
function formatLastTxnDate(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
): string {
  try {
    return formatIsoForDisplay(iso, dateDisplayFormat);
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
  /** Home CC row — opens Cards for this account (ledger stays on card tap). */
  onCardsPress?: () => void;
  /**
   * `list` — manage / settings row.
   * `home` — richer card with period I/E/T slots.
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
  /**
   * When true, show a small reconciled badge beside the Last txn title
   * (newest ledger line for this account is reconciled).
   */
  lastTransactionReconciled?: boolean;
  /** Period expense / investment / income / transfer for Home (form-signed). */
  periodStats?: {
    incomeMinor: number;
    incomeCount: number;
    expenseMinor: number;
    expenseCount: number;
    investmentMinor: number;
    investmentCount: number;
    transferMinor: number;
    transferCount: number;
  };
};

/**
 * Border lives on an inner View — Android often drops borders drawn on
 * Pressable (same fix as HeaderIconButton ring).
 */
export const AccountCard = memo(function AccountCard({
  account,
  balanceMinor,
  currencySymbol,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onPress,
  onCardsPress,
  variant = 'list',
  showType = true,
  lastTransactionDate = null,
  lastTransactionReconciled = false,
  periodStats,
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
  /** Same cash-flow sign for every account; label only differs for cards. */
  const displayBalanceMinor = balanceMinor;
  const balanceHint = account.isCreditCard ? 'Outstanding' : 'Balance';
  const a11yType = showType ? `, ${typeLabel}` : '';
  const lastTxnLabel = lastTransactionDate
    ? formatLastTxnDate(lastTransactionDate, dateDisplayFormat)
    : 'No transactions';
  /** Full well tint — subtle green / red by sign (zero stays neutral). */
  const balanceWellTone =
    displayBalanceMinor > 0
      ? styles.balanceWellPositive
      : displayBalanceMinor < 0
        ? styles.balanceWellNegative
        : null;

  if (variant === 'home') {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`${account.name}${a11yType}`}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.identity}>
              <EmojiIcon emoji={emoji} size="sm" />
              <View style={styles.identityText}>
                {showType ? (
                  <Text style={styles.typeLabel} numberOfLines={1}>
                    {typeLabel}
                  </Text>
                ) : null}
                <Text
                  style={[styles.name, styles.nameHome]}
                  numberOfLines={1}
                >
                  {account.name}
                </Text>
              </View>
            </View>
            <View style={styles.homeTrail}>
              {onCardsPress ? (
                <CreditCardBadge
                  accessibilityLabel={`${account.name} card statements`}
                  onPress={onCardsPress}
                />
              ) : null}
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </View>
          </View>

          <View style={styles.metrics}>
            <View style={styles.metricRow}>
              <View style={styles.metricWellStart}>
                <View style={styles.metricKeyRow}>
                  <Text style={styles.metricKey}>Last txn</Text>
                  {lastTransactionReconciled ? (
                    <ReconciledCheckBadge />
                  ) : null}
                </View>
                <View style={styles.metricValSlot}>
                  <Text
                    style={styles.metricVal}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.65}
                  >
                    {lastTxnLabel}
                  </Text>
                </View>
              </View>
              <View style={[styles.metricWellStart, balanceWellTone]}>
                <Text style={styles.metricKey}>{balanceHint}</Text>
                <MoneyText
                  minor={displayBalanceMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="md"
                  numberOfLines={1}
                  style={styles.balanceAmount}
                />
              </View>
            </View>

            <View style={styles.statsGrid}>
              <StatCell
                flow="expense"
                label="Expense"
                amountMinor={periodStats?.expenseMinor ?? 0}
                count={periodStats?.expenseCount ?? 0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
              />
              <StatCell
                flow="investment"
                label="Investment"
                amountMinor={periodStats?.investmentMinor ?? 0}
                count={periodStats?.investmentCount ?? 0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
              />
              <StatCell
                flow="income"
                label="Income"
                amountMinor={periodStats?.incomeMinor ?? 0}
                count={periodStats?.incomeCount ?? 0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
              />
              <StatCell
                flow="transfer"
                label="Transfer"
                amountMinor={periodStats?.transferMinor ?? 0}
                count={periodStats?.transferCount ?? 0}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
              />
            </View>
          </View>
        </GradientSurface>
      </AppPressable>
    );
  }

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}${a11yType}, ${balanceHint}`}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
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
                minor={displayBalanceMinor}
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
      </GradientSurface>
    </AppPressable>
  );
});

function StatCell({
  flow,
  label,
  amountMinor,
  count,
  currencySymbol,
  amountDisplayFormat,
}: {
  flow: PeriodFlowBucket;
  label: string;
  amountMinor: number;
  count: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const { text, color } = signedCashFlowAmountDisplay(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const txnLabel = count === 1 ? '1 txn' : `${count} txns`;

  return (
    <View style={styles.metricWell}>
      <Text style={[styles.metricKey, { color: periodFlowLabelColor(flow) }]}>
        {label}
      </Text>
      <Text
        style={[styles.statValue, { color }]}
        numberOfLines={1}
        // Phone thirds are narrow — scale down big crores instead of clipping.
        adjustsFontSizeToFit
        minimumFontScale={0.55}
      >
        {text}
      </Text>
      <Text style={styles.statCount}>{txnLabel}</Text>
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
   * Full card chrome on GradientSurface (not Pressable) so Android draws the
   * stroke on all four sides. Compact padding so more accounts fit on Home.
   * Fill/border from `cardGradients.custom`.
   */
  card: {
    gap: space[6],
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
  homeTrail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    flexShrink: 0,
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
    flexShrink: 1,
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
  /** Compact 2×2: Expense · Investment / Income · Transfer. */
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
  },
  /**
   * Last txn + Balance wells (Home): equal flex; Last txn date uses
   * {@link metricValSlot} below the label.
   */
  metricWellStart: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    alignItems: 'center',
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
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 0,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[4],
    paddingHorizontal: space[4],
    alignItems: 'center',
  },
  metricKeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    width: '100%',
    marginBottom: space[0],
  },
  metricKey: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  /** Value region below the label — centers date/amount in remaining well height. */
  metricValSlot: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  /** Profile date + weekday — denser than balance amount (base = 14). */
  metricVal: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    lineHeight: fontSize.input + 2,
    color: colors.textSoft,
    width: '100%',
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  /** Full width so adjustsFontSizeToFit knows the cell bounds; centered in well. */
  balanceAmount: {
    width: '100%',
    maxWidth: '100%',
    textAlign: 'center',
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
