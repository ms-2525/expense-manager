/**
 * Account ledger row — Option E split layout inside a bordered surface card
 * (Ivy-inspired separation: each txn reads as its own block).
 */

import {StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import { moneyColorRoleForSigned, type MoneyColorRole } from '@/ui/presentation';
import {
  ledgerCategoryTitle,
  ledgerKindLabel,
  ledgerPills,
} from '@/ui/components/transactionLedgerRow';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

type TransactionLedgerCardProps = {
  line: AccountLedgerLine;
  /** Signed delta for this account (already domain-computed). */
  amountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPress: () => void;
};

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

export function TransactionLedgerCard({
  line,
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
  onPress,
}: TransactionLedgerCardProps) {
  const amount = formatSignedMoneyMinor(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const balance = formatMoneyMinor(
    line.balanceAfterMinor,
    currencySymbol,
    amountDisplayFormat,
  );

  const flow =
    line.type === 'income'
      ? moneyFlow.income
      : line.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

  const kind = ledgerKindLabel(line.type);
  const title = ledgerCategoryTitle(line);
  const notes = line.remarks?.trim() ?? '';
  const pills = ledgerPills(line);
  const catEmoji =
    line.type !== 'transfer' ? resolveMasterEmoji(line.categoryIcon) : null;
  const subEmoji =
    line.type !== 'transfer' ? resolveMasterEmoji(line.subcategoryIcon) : null;
  const catName =
    line.type !== 'transfer' ? (line.categoryName?.trim() ?? '') : '';
  const subName =
    line.type !== 'transfer' ? (line.subcategoryName?.trim() ?? '') : '';
  const showCatSubIcons = line.type !== 'transfer' && (catName || subName);

  return (
    <AppPressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <View style={[styles.story, { borderLeftColor: flow.solid }]}>
          <Text style={[styles.kind, { color: flow.solid }]}>{kind}</Text>
          {showCatSubIcons ? (
            <View style={styles.titleRow}>
              {catName ? (
                <View style={styles.titlePart}>
                  {catEmoji ? (
                    <LeadingEmoji emoji={catEmoji} style={styles.masterGlyph} />
                  ) : null}
                  <Text style={styles.title} numberOfLines={1}>
                    {catName}
                  </Text>
                </View>
              ) : null}
              {catName && subName ? (
                <Text style={styles.titleSep}> : </Text>
              ) : null}
              {subName ? (
                <View style={styles.titlePart}>
                  {subEmoji ? (
                    <LeadingEmoji emoji={subEmoji} style={styles.masterGlyph} />
                  ) : null}
                  <Text style={styles.title} numberOfLines={1}>
                    {subName}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : title ? (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          {pills.length > 0 ? (
            <View style={styles.pillRow}>
              {pills.map((pill) => (
                <View
                  key={pill.key}
                  style={[
                    styles.pill,
                    pill.variant === 'payee' && styles.pillPayee,
                    pill.variant === 'mode' && styles.pillMode,
                    pill.variant === 'cashback' && styles.pillCashback,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillLabel,
                      pill.variant === 'cashback' && styles.pillLabelCashback,
                    ]}
                    numberOfLines={1}
                  >
                    {pill.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {notes ? (
            <Text style={styles.notes} numberOfLines={2}>
              {notes}
            </Text>
          ) : null}
        </View>

        <View style={styles.amountCol}>
          <Text
            style={[
              styles.amount,
              { color: moneyColor(moneyColorRoleForSigned(amount.minor)) },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {amount.text}
          </Text>
          <Text
            style={styles.balance}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            ({balance.text})
          </Text>
        </View>
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: layout.screenHorizontalPadding,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.88,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    paddingRight: space[10],
    paddingLeft: space[10],
  },
  story: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: 3,
    paddingLeft: space[10],
    gap: space[4],
  },
  kind: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    textTransform: 'uppercase',
    letterSpacing: 0.45,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    minWidth: 0,
    flexShrink: 1,
  },
  titlePart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    flexShrink: 1,
    minWidth: 0,
  },
  masterGlyph: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
  },
  titleSep: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
    flexShrink: 0,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    lineHeight: fontSize.body + 2,
    flexShrink: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
    marginTop: space[2],
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 2,
    maxWidth: 140,
    borderWidth: 1,
  },
  pillPayee: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: colors.strokeStrong,
  },
  pillMode: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: colors.strokeStrong,
  },
  pillCashback: {
    backgroundColor: 'rgba(201,173,85,0.14)',
    borderColor: 'rgba(201,173,85,0.42)',
  },
  pillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
  },
  pillLabelCashback: {
    color: colors.btnWarningLabel,
  },
  notes: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: fontSize.sm + 3,
    marginTop: space[2],
  },
  amountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 88,
    maxWidth: '42%',
    paddingTop: space[2],
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
  balance: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
    marginTop: space[2],
    textAlign: 'right',
  },
});
