/**
 * Pace matrix opened from the card %. Chrome matches Analysis type KPI matrix
 * (panel + column buttons). Values from domain `budgetPaceRows`.
 */
import { StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import { formatMoneyMinor } from '@/domain/money';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { BudgetPaintCard } from './budgetPaint';

const COLUMNS = [
  { key: 'budget', label: 'Budget', field: 'budgetMinor' },
  { key: 'spent', label: 'Spent', field: 'spentMinor' },
  { key: 'safe', label: 'Safe', field: 'safeMinor' },
] as const;

export function BudgetPaceSheet({
  visible,
  card,
  currencySymbol,
  amountFormat,
  onDismiss,
}: {
  visible: boolean;
  card: BudgetPaintCard | null;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  onDismiss: () => void;
}) {
  const rows = card?.pace ?? [];
  const spentTone =
    card?.flow === 'income' ? colors.moneyPositive : colors.moneyNegative;
  const colPaint = {
    budget: { soft: colors.primarySoft, solid: colors.primary },
    spent: {
      soft: card?.flow === 'income' ? colors.successSoft : colors.dangerSoft,
      solid: spentTone,
    },
    safe: { soft: colors.successSoft, solid: colors.moneyPositive },
  } as const;

  return (
    <CenteredOverlay
      visible={visible && card != null && rows.length > 0}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>
        {card ? `${card.name} pace` : 'Pace'}
      </Text>
      <View style={[analysisPanelStyles.panel, styles.table]}>
        <View style={styles.grid}>
          <View style={styles.labelCol}>
            <View style={styles.headCell} />
            {rows.map((row) => (
              <View key={row.grain} style={styles.bodyCell}>
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {row.label}
                </Text>
              </View>
            ))}
          </View>
          {COLUMNS.map((col) => {
            const paint = colPaint[col.key];
            return (
              <View
                key={col.key}
                style={[styles.typeCol, { backgroundColor: paint.soft }]}
              >
                <View style={styles.headCell}>
                  <Text
                    style={[styles.colHeadText, { color: paint.solid }]}
                    numberOfLines={1}
                  >
                    {col.label}
                  </Text>
                </View>
                {rows.map((row) => (
                  <View key={row.grain} style={styles.bodyCell}>
                    <Text
                      style={[styles.amount, { color: paint.solid }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {formatMoneyMinor(
                        row[col.field],
                        currencySymbol,
                        amountFormat,
                      ).text}
                    </Text>
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  table: { overflow: 'hidden' },
  grid: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  labelCol: {
    width: space[52],
    flexShrink: 0,
  },
  typeCol: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.strokeStrong,
  },
  headCell: {
    minHeight: space[32],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[2],
  },
  bodyCell: {
    minHeight: space[32],
    justifyContent: 'center',
    paddingHorizontal: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  rowLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingLeft: space[4],
  },
  colHeadText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
});
