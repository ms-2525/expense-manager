/**
 * Shared overlay title for breakup + pace. Icon + name + grain pill (fill-bar
 * tone). Envelope row is left-aligned: fill, Spent, Remaining / Over by.
 */
import { StyleSheet, Text, View } from 'react-native';

import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { BudgetBarTone, BudgetFlow } from '../domain';
import { budgetRemainingCopy, budgetSpentNetCopy } from './budgetFillCopy';
import { BudgetPill } from './BudgetPill';
import { toneLabelColor } from './budgetTone';

export type BudgetSheetEnvelope = {
  fillAmountMinor: number;
  spentMinor: number;
  remainingMinor: number;
  tone: BudgetBarTone | null;
  flow: BudgetFlow;
  active: boolean;
  /** Omit or match Spent to hide brackets. */
  rawNetMinor?: number;
};

export function BudgetSheetHead({
  title,
  titleIcon,
  grainLabel,
  envelope,
  currencySymbol,
  amountFormat,
}: {
  title: string;
  titleIcon?: string | null;
  grainLabel?: string | null;
  envelope?: BudgetSheetEnvelope | null;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
}) {
  const titleEmoji = resolveMasterEmoji(titleIcon);
  const money = (minor: number) =>
    formatMoneyMinor(minor, currencySymbol, amountFormat).text;
  const fillText = envelope ? money(envelope.fillAmountMinor) : null;
  const netCopy = envelope
    ? budgetSpentNetCopy({
        rawNetMinor: envelope.rawNetMinor ?? envelope.spentMinor,
        spentMinor: envelope.spentMinor,
        money,
      })
    : null;
  const spentText = envelope
    ? netCopy
      ? `Spent ${money(envelope.spentMinor)} ${netCopy}`
      : `Spent ${money(envelope.spentMinor)}`
    : null;
  const remainText = envelope
    ? budgetRemainingCopy({
        active: envelope.active,
        flow: envelope.flow,
        tone: envelope.tone,
        remainingMinor: envelope.remainingMinor,
        spentMinor: envelope.spentMinor,
        money,
      })
    : null;
  const remainColor = envelope
    ? toneLabelColor(envelope.tone, envelope.active)
    : colors.textSoft;

  return (
    <View style={styles.block}>
      <View style={styles.titleRow}>
        {titleEmoji ? <LeadingEmoji emoji={titleEmoji} /> : null}
        <Text
          style={[selectSheetStyles.sheetTitle, styles.titleText]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {grainLabel ? (
          <BudgetPill label={grainLabel} tone={envelope?.tone ?? null} />
        ) : null}
      </View>
      {fillText && spentText && remainText ? (
        <View style={styles.metrics}>
          <Text style={styles.fill} numberOfLines={1}>
            {fillText}
          </Text>
          <Text style={styles.spent} numberOfLines={1}>
            {spentText}
          </Text>
          <Text style={[styles.remain, { color: remainColor }]} numberOfLines={1}>
            {remainText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginBottom: space[12],
    gap: space[8],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
  },
  titleText: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'flex-start',
    gap: space[12],
  },
  fill: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  spent: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  remain: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
});
