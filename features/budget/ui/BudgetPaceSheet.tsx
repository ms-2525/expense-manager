/**
 * Pace matrix opened from the card %. Title chrome is `BudgetSheetHead`
 * (same as breakup). Matrix matches Analysis type KPI panel + column wells.
 * Amounts use body type; the grid scrolls sideways if it will not fit.
 * Divisor captions sit under each cell. Overlay footer: Edit (stored cards)
 * then `BUDGET_PACE_SPENT_HINT`.
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import { formatMoneyMinor } from '@/domain/money';
import {
  ANALYSIS_MATRIX_COL_MIN_W,
  analysisMatrixRowAlign,
} from '@/ui/analysis/analysisMatrixChrome';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

import { formatBudgetGrainLabel } from '../domain';
import { BudgetSheetHead } from './BudgetSheetHead';
import { BUDGET_PACE_SPENT_HINT } from './budgetFillCopy';
import type { BudgetPaintCard } from './budgetPaint';

const COLUMNS = [
  { key: 'budget', label: 'Budget', field: 'budgetMinor', divisor: 'budgetDivisor' },
  { key: 'spent', label: 'Spent', field: 'spentMinor', divisor: 'spentDivisor' },
  { key: 'safe', label: 'Safe', field: 'safeMinor', divisor: 'safeDivisor' },
] as const;

export function BudgetPaceSheet({
  visible,
  card,
  titleIcon,
  currencySymbol,
  amountFormat,
  onDismiss,
  onEdit,
}: {
  visible: boolean;
  card: BudgetPaintCard | null;
  titleIcon?: string | null;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  onDismiss: () => void;
  onEdit?: () => void;
}) {
  const rows = card?.pace ?? [];
  const grainLabel = card ? formatBudgetGrainLabel(card.grain) : null;
  const spentTone =
    card?.flow === 'income' ? colors.moneyPositive : colors.moneyNegative;
  const colPaint = {
    budget: { soft: colors.primarySoft, solid: colors.primaryInk },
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
      footer={
        <View style={styles.sheetFooter}>
          {onEdit ? (
            <Button label="Edit budget" variant="primary" onPress={onEdit} />
          ) : null}
          <Text
            style={[
              selectSheetStyles.sheetHint,
              onEdit ? styles.hintAfterEdit : null,
            ]}
          >
            {BUDGET_PACE_SPENT_HINT}
          </Text>
        </View>
      }
    >
      <BudgetSheetHead
        title={card ? `${card.name} pace` : 'Pace'}
        titleIcon={titleIcon ?? card?.icon}
        grainLabel={grainLabel}
        envelope={card}
        currencySymbol={currencySymbol}
        amountFormat={amountFormat}
      />
      <View style={[analysisPanelStyles.panel, styles.table]}>
        <ScrollView
          horizontal
          nestedScrollEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
        >
          <View style={styles.grid}>
            <View style={styles.headerRow}>
              <View style={[styles.labelCol, styles.headCell]} />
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
                  </View>
                );
              })}
            </View>
            {rows.map((row) => (
              <View key={row.grain} style={styles.bodyRow}>
                <View style={[styles.labelCol, styles.bodyCell]}>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {row.label}
                  </Text>
                </View>
                {COLUMNS.map((col) => {
                  const paint = colPaint[col.key];
                  const caption = row[col.divisor];
                  return (
                    <View
                      key={col.key}
                      style={[styles.typeCol, { backgroundColor: paint.soft }]}
                    >
                      <View style={styles.bodyCell}>
                        <Text
                          style={[styles.amount, { color: paint.solid }]}
                          numberOfLines={1}
                        >
                          {formatMoneyMinor(
                            row[col.field],
                            currencySymbol,
                            amountFormat,
                          ).text}
                        </Text>
                        {caption ? (
                          <Text style={styles.divisor} numberOfLines={1}>
                            {caption}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  table: { overflow: 'hidden' },
  grid: {
    minWidth: '100%',
  },
  headerRow: {
    ...analysisMatrixRowAlign,
    minWidth: '100%',
  },
  bodyRow: {
    ...analysisMatrixRowAlign,
    minWidth: '100%',
  },
  labelCol: {
    width: space[72],
    flexShrink: 0,
  },
  typeCol: {
    flexGrow: 1,
    flexShrink: 0,
    minWidth: ANALYSIS_MATRIX_COL_MIN_W,
    justifyContent: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.strokeStrong,
  },
  headCell: {
    minHeight: space[36],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[6],
  },
  bodyCell: {
    minHeight: space[48],
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: space[4],
    paddingHorizontal: space[6],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
    gap: space[2],
  },
  rowLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    paddingLeft: space[8],
  },
  colHeadText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    textAlign: 'center',
  },
  divisor: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  sheetFooter: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  hintAfterEdit: {
    marginTop: space[12],
    marginBottom: 0,
  },
});
