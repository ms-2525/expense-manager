import { type ReactElement } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { CreditCardCycleSnapshot } from '@/domain/creditCardStatus';
import type { DateDisplayFormat } from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import { CardsColumnStrip } from './CardsColumnStrip';
import {
  CYCLE_PAYMENT_PENDING_LABEL,
  dueInDaysLabel,
  formatCardDate,
  formatPeriodRangeLabel,
  inNextDaysLabel,
  lateByDaysLabel,
  overdueDaysLabel,
} from './cardsCopy';
import { BOX_SHELL, CARD_SHELL } from './cardsStatusChrome';
import { DaysPill, type DaysPillTone } from './DaysPill';

type PillTone = 'blue' | 'red' | 'green' | 'late';
type PayDateTone = 'partial' | 'on-time' | 'late';

type CardsCycleCardProps = {
  cycle: CreditCardCycleSnapshot;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  /** Open statement ledger (charges + payments for this cycle). */
  onPress?: () => void;
  accessibilityLabel?: string;
  /**
   * Bill-tracker detail: hide CF / cycle charges / cashback / balance
   * (those are ledger-only). Closed still shows Due · Paid · Pending.
   */
  hideLedgerExtras?: boolean;
  /** Tracker blank statement — Due / Pending paint as an em dash. */
  unspecifiedDue?: boolean;
  /**
   * Tracker closed cycle: green Toggle / Payment / Tog+Pay under the
   * period line. Ledger cards omit this.
   */
  paidViaLabel?: string | null;
};

function plain(
  minor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  return formatMoneyMinor(minor, currencySymbol, amountDisplayFormat).text;
}

function MoneyLine({
  label,
  value,
  strong,
  valueTone,
  /** Hairline above the rupee only (Due / Paid on the cycle list). */
  amountRule,
}: {
  label: string;
  value: string;
  strong?: boolean;
  valueTone?: 'pos' | 'neg';
  amountRule?: boolean;
}) {
  return (
    <View style={styles.moneyLine}>
      <Text style={[styles.moneyLab, strong && styles.moneyStrong]}>{label}</Text>
      <View style={styles.moneyValWrap}>
        {amountRule ? <View style={styles.amountRule} pointerEvents="none" /> : null}
        <Text
          style={[
            styles.moneyVal,
            strong && styles.moneyStrong,
            valueTone === 'pos' && styles.pos,
            valueTone === 'neg' && styles.neg,
          ]}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function DateCol({
  label,
  value,
  valueStyle,
  pill,
}: {
  label: string;
  value: string;
  valueStyle?: TextStyle;
  pill?: { label: string; tone: DaysPillTone };
}): ReactElement {
  return (
    <View style={styles.centerCol}>
      <Text style={styles.dateLab}>{label}</Text>
      <Text style={[styles.dateVal, valueStyle]}>{value}</Text>
      {pill ? (
        <DaysPill label={pill.label} tone={pill.tone} align="center" />
      ) : null}
    </View>
  );
}

function statusPill(cycle: CreditCardCycleSnapshot): {
  label: string;
  tone: PillTone;
} {
  if (cycle.isOpen || cycle.color === 'blue') {
    return { label: 'Open cycle', tone: 'blue' };
  }
  if (cycle.color === 'red') {
    return { label: CYCLE_PAYMENT_PENDING_LABEL, tone: 'red' };
  }
  if (cycle.paidLate) {
    return { label: 'Late', tone: 'late' };
  }
  return { label: 'Paid', tone: 'green' };
}

function paymentDateTone(cycle: CreditCardCycleSnapshot): PayDateTone | null {
  if (cycle.color === 'red') return 'partial';
  if (cycle.paidLate) return 'late';
  if (cycle.color === 'green') return 'on-time';
  return null;
}

function openDaysPill(
  days: number | null | undefined,
): { label: string; tone: DaysPillTone } | undefined {
  if (days == null) return undefined;
  return { label: inNextDaysLabel(Math.max(0, days)), tone: 'grey' };
}

function closedDuePill(
  cycle: CreditCardCycleSnapshot,
): { label: string; tone: DaysPillTone } | undefined {
  if (cycle.daysPending == null) return undefined;
  if (cycle.daysPendingKind === 'overdue') {
    return { label: overdueDaysLabel(cycle.daysPending), tone: 'warn' };
  }
  if (cycle.daysPendingKind === 'due_in') {
    return { label: dueInDaysLabel(cycle.daysPending), tone: 'grey' };
  }
  return undefined;
}

export function CardsCycleCard({
  cycle,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
  onPress,
  accessibilityLabel = 'View statement transactions',
  hideLedgerExtras = false,
  unspecifiedDue = false,
  paidViaLabel,
}: CardsCycleCardProps) {
  const hue = cycle.color;
  const pill = statusPill(cycle);
  const payTone = paymentDateTone(cycle);
  const payLabel =
    cycle.color === 'green' &&
    (cycle.fullyPaidDateIso != null || cycle.lastPaymentDateIso != null)
      ? 'Fully paid on'
      : 'Last payment';
  const payDateIso =
    cycle.color === 'green'
      ? cycle.fullyPaidDateIso ?? cycle.lastPaymentDateIso
      : cycle.lastPaymentDateIso;
  const showLedgerExtras = !hideLedgerExtras;
  const showMoneyBlock = showLedgerExtras || !cycle.isOpen;
  const dueText = unspecifiedDue
    ? '—'
    : plain(cycle.dueMinor, currencySymbol, amountDisplayFormat);
  const paidText =
    cycle.paidMinor == null
      ? '—'
      : plain(cycle.paidMinor, currencySymbol, amountDisplayFormat);
  const pendingText = unspecifiedDue
    ? '—'
    : plain(cycle.pendingMinor ?? 0, currencySymbol, amountDisplayFormat);

  const body = (
    <View style={[styles.card, CARD_SHELL[hue]]}>
      <View style={styles.titleRow}>
        <View style={styles.periodCol}>
          <Text
            style={styles.period}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {formatPeriodRangeLabel(
              cycle.periodStartIso,
              cycle.periodEndIso,
              dateDisplayFormat,
            )}
          </Text>
          {paidViaLabel ? (
            <DaysPill
              label={paidViaLabel}
              tone="ok"
              style={styles.viaUnderPeriod}
            />
          ) : null}
        </View>
        <View style={[styles.chip, CHIP_SHELL[pill.tone]]}>
          <Text style={[styles.chipText, CHIP_LABEL[pill.tone]]}>
            {pill.label}
          </Text>
        </View>
      </View>

      {showMoneyBlock ? (
        <View style={styles.moneyBlock}>
          {showLedgerExtras ? (
            <>
              <MoneyLine
                label="Carry-forward"
                value={plain(cycle.cfMinor, currencySymbol, amountDisplayFormat)}
              />
              <MoneyLine
                label={cycle.isOpen ? 'Current cycle' : 'Cycle charges'}
                value={plain(
                  cycle.activityMinor,
                  currencySymbol,
                  amountDisplayFormat,
                )}
              />
            </>
          ) : null}
          <MoneyLine
            label="Due amount"
            value={dueText}
            strong
            amountRule
          />
          {cycle.isOpen ? (
            showLedgerExtras ? (
              <MoneyLine
                label="Balance position"
                value={plain(
                  cycle.balancePositionMinor ?? cycle.dueMinor,
                  currencySymbol,
                  amountDisplayFormat,
                )}
                strong
              />
            ) : null
          ) : (
            <>
              <MoneyLine
                label="Paid"
                value={paidText}
                valueTone={cycle.paidMinor == null ? undefined : 'pos'}
                amountRule
              />
              <MoneyLine
                label="Pending"
                value={pendingText}
                valueTone={
                  unspecifiedDue
                    ? undefined
                    : (cycle.pendingMinor ?? 0) >= 100
                      ? 'neg'
                      : 'pos'
                }
              />
            </>
          )}
        </View>
      ) : null}

      <View style={styles.boxes}>
        <View style={[styles.box, BOX_SHELL[hue]]}>
          {cycle.isOpen ? (
            <CardsColumnStrip columns={2}>
              <DateCol
                label="Statement date"
                value={formatCardDate(
                  cycle.statementDateIso,
                  dateDisplayFormat,
                )}
                pill={openDaysPill(cycle.statementDays)}
              />
              <DateCol
                label="Due date"
                value={formatCardDate(cycle.dueDateIso, dateDisplayFormat)}
                pill={openDaysPill(cycle.dueDays)}
              />
            </CardsColumnStrip>
          ) : (
            <>
              <CardsColumnStrip columns={3}>
                <DateCol
                  label="Statement date"
                  value={formatCardDate(
                    cycle.statementDateIso,
                    dateDisplayFormat,
                  )}
                />
                <DateCol
                  label="Due date"
                  value={formatCardDate(cycle.dueDateIso, dateDisplayFormat)}
                  pill={closedDuePill(cycle)}
                />
                <DateCol
                  label={payLabel}
                  value={
                    payDateIso
                      ? formatCardDate(payDateIso, dateDisplayFormat)
                      : '—'
                  }
                  valueStyle={payTone ? PAY_DATE_TONE[payTone] : undefined}
                  pill={
                    cycle.paidLate && cycle.lateByDays != null
                      ? {
                          label: lateByDaysLabel(cycle.lateByDays),
                          tone: 'warn',
                        }
                      : undefined
                  }
                />
              </CardsColumnStrip>
              {cycle.coveredByPrior ? (
                <Text style={styles.note}>
                  {cycle.coveredByPrior.note}
                  {cycle.coveredByPrior.paymentDateIso
                    ? ` · ${formatCardDate(
                        cycle.coveredByPrior.paymentDateIso,
                        dateDisplayFormat,
                      )}`
                    : ''}
                </Text>
              ) : null}
            </>
          )}
        </View>

        {showLedgerExtras ? (
          <View style={[styles.box, BOX_SHELL[hue], styles.centerCol]}>
            <Text style={styles.dateLab}>Cashback (net)</Text>
            <Text style={styles.cashVal}>
              {plain(cycle.cashbackMinor, currencySymbol, amountDisplayFormat)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <AppPressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {body}
      </AppPressable>
    );
  }
  return body;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    borderWidth: 1.5,
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    gap: space[12],
    backgroundColor: colors.surface,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
  },
  periodCol: {
    flex: 1,
    minWidth: 0,
    gap: space[4],
  },
  period: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  viaUnderPeriod: {
    marginTop: 0,
  },
  chip: {
    flexShrink: 0,
    paddingHorizontal: space[10],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
  },
  moneyBlock: {
    gap: space[4],
  },
  moneyLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space[12],
  },
  moneyLab: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
  moneyValWrap: {
    position: 'relative',
    alignItems: 'flex-end',
  },
  /**
   * Above Due amount and Paid rupees only (CF+charges → due; due → paid).
   * Absolutely positioned so rows do not reflow.
   */
  amountRule: {
    position: 'absolute',
    right: 0,
    top: -(space[4] / 2 + 0.5),
    width: 88,
    height: 1,
    backgroundColor: colors.fieldBorder,
  },
  moneyVal: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  moneyStrong: {
    fontFamily: fonts.bold,
    color: colors.textPrimary,
  },
  pos: { color: colors.moneyPositive },
  neg: { color: colors.moneyNegative },
  boxes: {
    gap: space[8],
  },
  box: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: space[4],
    gap: space[6],
  },
  centerCol: {
    alignItems: 'center',
  },
  dateLab: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
    marginBottom: 2,
    textAlign: 'center',
  },
  dateVal: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cashVal: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  note: {
    marginTop: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    lineHeight: 18,
  },
});

const CHIP_SHELL: Record<PillTone, ViewStyle> = {
  blue: {
    backgroundColor: 'rgba(28, 108, 255, 0.16)',
    borderColor: 'rgba(28, 108, 255, 0.4)',
  },
  red: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(255, 122, 138, 0.4)',
  },
  green: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(61, 222, 122, 0.4)',
  },
  late: {
    backgroundColor: colors.accentOrangeSoft,
    borderColor: 'rgba(246, 128, 2, 0.45)',
  },
};

const CHIP_LABEL: Record<PillTone, TextStyle> = {
  blue: { color: colors.primaryBright },
  red: { color: colors.moneyNegative },
  green: { color: colors.moneyPositive },
  late: { color: colors.accentOrange },
};

const PAY_DATE_TONE: Record<PayDateTone, TextStyle> = {
  /** Pending / partial payment — same amber as Cancel / warning chrome. */
  partial: { color: colors.btnWarningLabel },
  'on-time': { color: colors.moneyPositive },
  late: { color: colors.moneyNegative },
};
