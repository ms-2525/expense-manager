import { StyleSheet, Text, View } from 'react-native';

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

import {
  budgetDateRangeCopy,
  budgetFillShowsDates,
  budgetRemainingCopy,
  budgetSpentNetCopy,
} from './budgetFillCopy';
import type { BudgetPaintCard } from './budgetPaint';
import { BudgetLinkedMark } from './BudgetLinkedMark';
import {
  barColor,
  budgetCountPaint,
  budgetToneBucket,
  toneLabelColor,
} from './budgetTone';

function cardDateRange(
  card: BudgetPaintCard,
  dateFormat: DateDisplayFormat,
): string {
  const start = formatIsoForDisplay(card.startIso, dateFormat, {
    withWeekday: false,
  });
  const end = card.endIso
    ? formatIsoForDisplay(card.endIso, dateFormat, { withWeekday: false })
    : null;
  return budgetDateRangeCopy(start, end);
}

export function BudgetFillRow({
  card,
  parentCard,
  currencySymbol,
  amountFormat,
  dateFormat,
  showInactiveChip = false,
  nested = false,
  onPressPercent,
}: {
  card: BudgetPaintCard;
  parentCard?: BudgetPaintCard | null;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  showInactiveChip?: boolean;
  nested?: boolean;
  onPressPercent?: (card: BudgetPaintCard) => void;
}) {
  const showDates = budgetFillShowsDates(
    card.parentBudgetId,
    card,
    parentCard ?? undefined,
  );
  return (
    <View style={[styles.root, nested && styles.rootNested]}>
      <BudgetFillTitle
        card={card}
        showInactiveChip={showInactiveChip}
        nested={nested}
        dateRange={showDates ? cardDateRange(card, dateFormat) : null}
        onPressPercent={onPressPercent}
      />
      <BudgetFillMetrics
        card={card}
        currencySymbol={currencySymbol}
        amountFormat={amountFormat}
        nested={nested}
      />
    </View>
  );
}

export function BudgetFillTitle({
  card,
  name = card.name,
  showLeadingEmoji = true,
  showInactiveChip = false,
  nested = false,
  dateRange = null,
  onPressPercent,
  showLinkedMark = false,
  grainChips = null,
}: {
  card: BudgetPaintCard;
  /** Category-board grain card uses the grain label, not the category name. */
  name?: string;
  showLeadingEmoji?: boolean;
  showInactiveChip?: boolean;
  nested?: boolean;
  dateRange?: string | null;
  onPressPercent?: (card: BudgetPaintCard) => void;
  /** Display-only when 2+ parent budgets share the category. */
  showLinkedMark?: boolean;
  /** Category board: colored grain chips instead of a plain title. */
  grainChips?: {
    chips: FilterChipItem[];
    selectedKey: string;
    onSelect: (key: string) => void;
  } | null;
}) {
  const showName = Boolean(name?.trim()) && grainChips == null;
  const emoji = showLeadingEmoji ? resolveMasterEmoji(card.icon) : null;
  const toneColor = toneLabelColor(card.tone, card.active);
  const pctLabel = card.percent == null ? '—' : `${card.percent}%`;
  const paceOpen = Boolean(onPressPercent && card.pace.length > 0);
  const bucket = budgetToneBucket(card.tone);
  const pctPaint =
    paceOpen && bucket != null ? budgetCountPaint(bucket) : null;
  const pct = (
    <Text
      style={[
        styles.pct,
        nested && styles.pctNested,
        { color: pctPaint?.color ?? toneColor },
      ]}
    >
      {pctLabel}
    </Text>
  );
  return (
    <View style={styles.titleBlock}>
      <View style={styles.nmRow}>
        {emoji ? <LeadingEmoji emoji={emoji} /> : null}
        {showName ? (
          <TitleAboveSubtext
            style={[styles.name, nested && styles.nameNested]}
            numberOfLines={1}
          >
            {name}
          </TitleAboveSubtext>
        ) : null}
        {grainChips ? (
          <FilterChipStrip
            chips={grainChips.chips}
            selectedKey={grainChips.selectedKey}
            onSelect={grainChips.onSelect}
            style={styles.grainChips}
          />
        ) : null}
        {showLinkedMark ? <BudgetLinkedMark /> : null}
        {paceOpen ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`${pctLabel} pace for ${card.name}`}
            hitSlop={8}
            onPress={() => onPressPercent?.(card)}
            style={[
              styles.pctHit,
              pctPaint
                ? {
                    borderColor: pctPaint.borderColor,
                    backgroundColor: pctPaint.backgroundColor,
                  }
                : null,
            ]}
          >
            {pct}
          </AppPressable>
        ) : (
          pct
        )}
      </View>
      {dateRange ? (
        <Subtext style={styles.dates} numberOfLines={1}>
          {dateRange}
        </Subtext>
      ) : null}
      {showInactiveChip && !card.active ? (
        <View style={styles.inactiveTag}>
          <Text style={styles.inactiveTagText}>Not active</Text>
        </View>
      ) : null}
    </View>
  );
}

export function BudgetFillMetrics({
  card,
  currencySymbol,
  amountFormat,
  nested = false,
}: {
  card: BudgetPaintCard;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  nested?: boolean;
}) {
  const money = (minor: number) =>
    formatMoneyMinor(minor, currencySymbol, amountFormat).text;
  const fillColor = card.active ? barColor(card.tone) : null;
  const toneColor = toneLabelColor(card.tone, card.active);
  const netCopy = budgetSpentNetCopy({
    rawNetMinor: card.rawNetMinor,
    spentMinor: card.spentMinor,
    money,
  });
  const barWidth =
    card.active && card.percent != null
      ? Math.min(100, Math.max(0, card.percent))
      : 0;
  return (
    <View style={[styles.metrics, nested && styles.metricsNested]}>
      <View style={styles.moneyLine}>
        <Text
          style={[styles.spent, nested && styles.spentNested]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {money(card.spentMinor)}
        </Text>
        <Text
          style={[styles.of, nested && styles.ofNested]}
          numberOfLines={1}
        >
          of {money(card.fillAmountMinor)}
        </Text>
      </View>
      {netCopy ? (
        <Subtext style={styles.netBrackets} numberOfLines={1}>
          {netCopy}
        </Subtext>
      ) : null}
      <Text
        style={[
          styles.remain,
          nested && styles.remainNested,
          { color: toneColor },
        ]}
      >
        {budgetRemainingCopy({
          active: card.active,
          flow: card.flow,
          tone: card.tone,
          remainingMinor: card.remainingMinor,
          spentMinor: card.spentMinor,
          money,
        })}
      </Text>
      {fillColor ? (
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${barWidth}%`, backgroundColor: fillColor },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

export function parentBudgetDateRange(
  card: BudgetPaintCard,
  dateFormat: DateDisplayFormat,
): string | null {
  if (!budgetFillShowsDates(card.parentBudgetId, card)) return null;
  return cardDateRange(card, dateFormat);
}

const styles = StyleSheet.create({
  root: { flex: 1, minWidth: 0, gap: space[8] },
  rootNested: { gap: space[6] },
  titleBlock: { minWidth: 0, gap: space[4] },
  nmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.title,
  },
  nameNested: {
    fontSize: fontSize.body,
  },
  grainChips: {
    flex: 1,
    minWidth: 0,
  },
  pct: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    flexShrink: 0,
  },
  pctNested: {
    fontSize: fontSize.base,
  },
  pctHit: {
    flexShrink: 0,
    paddingHorizontal: space[6],
    paddingVertical: space[2],
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  netBrackets: {
    color: colors.textMuted,
  },
  dates: {
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
  inactiveTag: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: space[3],
  },
  inactiveTagText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  metrics: { gap: space[4] },
  metricsNested: { gap: space[2] },
  moneyLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[8],
  },
  spent: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  spentNested: {
    fontSize: fontSize.lg,
  },
  of: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textSoft,
  },
  ofNested: {
    fontSize: fontSize.base,
  },
  remain: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
  },
  remainNested: {
    fontSize: fontSize.sm,
  },
  track: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.strokeStrong,
    overflow: 'hidden',
    marginTop: space[2],
  },
  fill: { height: 8, borderRadius: radii.pill, maxWidth: '100%' },
});
