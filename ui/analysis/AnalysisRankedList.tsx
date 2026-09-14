/**
 * Shared ranked bar list for Tags / Payees / Payment modes.
 * Same ranking math (share %, proportional bars) — chrome matches hub list panels.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisFlow } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';

export type RankedListItem = {
  key: string;
  name: string;
  amountMinor: number;
  /** Optional second line under the name. */
  sub?: string;
};

/** Map domain ranking rows into list items (tags / payees / modes). */
export function rankedListItemsFromNames(
  rows: readonly { name: string; amountMinor: number }[],
): RankedListItem[] {
  return rows.map((t) => ({
    key: t.name,
    name: t.name,
    amountMinor: t.amountMinor,
  }));
}

type Props = {
  title: string;
  subtitle?: string;
  items: RankedListItem[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** When set, amounts are signed for polarity (expense → negative). */
  flow?: AnalysisFlow;
  emptyText?: string;
  /** When set, a row tap drills into that bucket’s transactions. */
  onPressItem?: (item: RankedListItem) => void;
};

export function AnalysisRankedList({
  title,
  subtitle,
  items,
  currencySymbol,
  amountDisplayFormat,
  flow,
  emptyText = 'No data for this window.',
  onPressItem,
}: Props) {
  const maxAmt = Math.max(1, ...items.map((i) => Math.abs(i.amountMinor)));
  // Share uses |amounts| so refunds still contribute to bar scale; sum of
  // signed nets can be small when refunds cancel spends.
  const sumAmt =
    items.reduce((s, i) => s + Math.abs(i.amountMinor), 0) || 1;
  const barColor =
    flow === 'income'
      ? moneyFlow.income.solid
      : flow === 'expense'
        ? moneyFlow.expense.solid
        : flow === 'transfer'
          ? moneyFlow.transfer.solid
          : flow === 'investment'
            ? colors.accentOrange
            : colors.primaryInk;
  const legendLabel =
    flow === 'income'
      ? 'Income'
      : flow === 'expense'
        ? 'Expense'
        : flow === 'transfer'
          ? 'Transfer'
          : flow === 'investment'
            ? 'Investment'
            : 'Amount';

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader title={title} subtitle={subtitle} />
      {items.length === 0 ? (
        <EmptyState
          icon="list-outline"
          title="No data"
          body={emptyText}
        />
      ) : (
        <View style={analysisPanelStyles.panel}>
          <View style={styles.panelHead}>
            <Text style={styles.headMeta}>
              {items.length} item{items.length !== 1 ? 's' : ''} · share of list total
            </Text>
            <View style={analysisPanelStyles.legendItem}>
              <View
                style={[analysisPanelStyles.swatch, { backgroundColor: barColor }]}
              />
              <Text style={analysisPanelStyles.legendLabel}>{legendLabel}</Text>
            </View>
          </View>
          {items.map((item, i) => {
            // Domain rankings already use Global cash-flow polarity.
            const displayMinor = item.amountMinor;
            const barPct = Math.min(
              100,
              (Math.abs(item.amountMinor) / maxAmt) * 100,
            );
            const sharePct = Math.round(
              (Math.abs(item.amountMinor) / sumAmt) * 100,
            );
            const rowStyle = [
              styles.row,
              i < items.length - 1 && styles.rowBorder,
            ];
            const body = (
              <>
                <Text style={styles.pos}>{i + 1}</Text>
                <View style={styles.meta}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.share}>{sharePct}%</Text>
                  </View>
                  {item.sub ? (
                    <Subtext numberOfLines={1}>{item.sub}</Subtext>
                  ) : null}
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${barPct}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                </View>
                <MoneyText
                  minor={displayMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="md"
                  numberOfLines={1}
                  style={styles.val}
                />
              </>
            );
            if (!onPressItem) {
              return (
                <View key={item.key} style={rowStyle}>
                  {body}
                </View>
              );
            }
            return (
              <AppPressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={`View transactions for ${item.name}`}
                onPress={() => onPressItem(item)}
                style={rowStyle}
              >
                {body}
              </AppPressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: space[10],
    paddingVertical: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  headMeta: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[10],
    paddingHorizontal: space[10],
    gap: space[10],
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.stroke },
  pos: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    width: 22,
  },
  meta: { flex: 1, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[6],
  },
  name: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  share: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  barTrack: {
    height: 4,
    backgroundColor: colors.stroke,
    borderRadius: radii.pill,
    overflow: 'hidden',
    marginTop: space[4],
  },
  barFill: { height: '100%', borderRadius: radii.pill, minWidth: 2 },
  val: { fontFamily: fonts.semibold, maxWidth: 96 },
});
