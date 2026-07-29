import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/** Display label for type name or blank. */
export function formatAccountTypeLabel(type: string | null): string {
  return type?.trim() ? type : 'No type';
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
   * `list` — compact row for Accounts tab.
   * `home` — richer card with period I/E/T slots (zeros until ticket 08).
   */
  variant?: 'list' | 'home';
};

export function AccountCard({
  account,
  balanceMinor,
  currencySymbol,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onPress,
  variant = 'list',
}: AccountCardProps) {
  const asOfLabel = (() => {
    try {
      return formatIsoForDisplay(account.openingAsOfDate, dateDisplayFormat, {
        withWeekday: true,
      });
    } catch {
      return account.openingAsOfDate;
    }
  })();

  const typeLabel = formatAccountTypeLabel(account.type);
  const emoji = resolveAccountEmoji(account.icon, account.type);

  if (variant === 'home') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${account.name}, ${typeLabel}`}
        onPress={onPress}
        style={({ pressed }) => [styles.homeCard, pressed && styles.pressed]}
      >
        <View style={styles.homeTop}>
          <View style={styles.homeIdentity}>
            <EmojiIcon emoji={emoji} />
            <View style={styles.homeText}>
              <Text style={styles.typeLabel}>{typeLabel}</Text>
              <Text style={styles.homeName} numberOfLines={1}>
                {account.name}
              </Text>
            </View>
          </View>
          <MoneyText
            minor={balanceMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="lg"
          />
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
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, ${typeLabel}`}
      onPress={onPress}
      style={({ pressed }) => [styles.listCard, pressed && styles.pressed]}
    >
      <EmojiIcon emoji={emoji} />
      <View style={styles.body}>
        <Text style={styles.listName} numberOfLines={1}>
          {account.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {typeLabel} · as of {asOfLabel}
        </Text>
      </View>
      <MoneyText
        minor={balanceMinor}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        size="md"
      />
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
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
    <View style={styles.statCell}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{formatted.text}</Text>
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

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.9,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: space[14],
    paddingHorizontal: space[14],
  },
  homeCard: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: space[16],
    gap: space[16],
  },
  homeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  homeIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    flex: 1,
    minWidth: 0,
  },
  homeText: {
    flex: 1,
    minWidth: 0,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  typeLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  homeName: {
    marginTop: space[2],
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  listName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  meta: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    color: colors.textMuted,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
    paddingTop: space[12],
  },
  statCell: {
    flex: 1,
  },
  statLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statValue: {
    marginTop: space[4],
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
  },
  statCount: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
});
