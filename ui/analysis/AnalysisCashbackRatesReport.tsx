/**
 * Cashback rates report — cat/sub or payee × account, % × count.
 * Chrome copied from AnalysisMatrix (shell, sticky labels, expand).
 * Earn ₹ stays on the Cashback report.
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { MasterScope } from '@/domain/masters';
import {
  cashbackRatesReportForAccount,
  cashbackRatesRowTxnCounts,
  type CashbackRateUsage,
  type CashbackRatesCategoryRow,
  type CashbackRatesCell,
  type CashbackRatesColumn,
  type CashbackRatesPayeeRow,
  type CashbackRatesReport,
  type CashbackRatesSubRow,
} from '@/domain/analysis';
import { formatPercentLabel } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import {
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  ANALYSIS_MATRIX_COL_MIN_W,
  ANALYSIS_MATRIX_HEADER_H,
  ANALYSIS_MATRIX_LABEL_W,
} from './analysisMatrixChrome';
import { fillColumnWidths } from './analysisMatrixFill';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';
import type { CashbackRatesCellPress } from './cashbackRatesCell';

const LABEL_W = ANALYSIS_MATRIX_LABEL_W;
const COL_W = ANALYSIS_MATRIX_COL_MIN_W;
const HEADER_H = ANALYSIS_MATRIX_HEADER_H;
const ROW_MIN_H = 54;
const RATE_LINE_H = 22;

export type CashbackRatesDimension = 'categories' | 'payees';

const DIM_CHIPS: readonly FilterChipItem[] = [
  { key: 'categories', label: 'Categories', tone: 'blue' },
  { key: 'payees', label: 'Payees', tone: 'amber' },
];

type Props = {
  report: CashbackRatesReport;
  categoryMasterScope: MasterScope;
  payeeMasterScope: MasterScope;
  windowRangeLabel: string;
  onPressCell: (cell: CashbackRatesCellPress) => void;
};

function isDimension(v: string): v is CashbackRatesDimension {
  return v === 'categories' || v === 'payees';
}

function maxRatesInCells(cells: readonly CashbackRatesCell[]): number {
  return Math.max(1, ...cells.map((c) => Math.max(c.rates.length, 1)));
}

function rowHeight(cells: readonly CashbackRatesCell[]): number {
  return Math.max(ROW_MIN_H, space[16] + maxRatesInCells(cells) * RATE_LINE_H);
}

function emptyCell(accountId: string): CashbackRatesCell {
  return { accountId, rates: [], totalTxnCount: 0 };
}

function txnCountCaption(cells: readonly CashbackRatesCell[]): string {
  const { cashbackTxnCount, totalTxnCount } = cashbackRatesRowTxnCounts(cells);
  return `${cashbackTxnCount} of ${totalTxnCount}`;
}

function columnCaption(columns: readonly CashbackRatesColumn[]): string {
  if (columns.length === 1) return columns[0]!.accountName;
  return `${columns.length} accounts`;
}

function RateStack({
  cell,
  column,
  onPress,
}: {
  cell: CashbackRatesCell;
  column: CashbackRatesColumn;
  onPress: (rate: CashbackRateUsage) => void;
}) {
  if (cell.rates.length === 0) {
    return <Text style={styles.dash}>—</Text>;
  }
  return (
    <View style={styles.rateStack}>
      {cell.rates.map((rate) => (
        <AppPressable
          key={`${column.accountId}-${rate.percentBp}`}
          accessibilityRole="button"
          accessibilityLabel={`${formatPercentLabel(rate.percentBp)}, ${rate.txnCount} times, ${column.accountName}`}
          onPress={() => onPress(rate)}
          style={styles.rateHit}
        >
          <Text style={styles.pct}>{formatPercentLabel(rate.percentBp)}</Text>
          <Text style={styles.cnt}>×{rate.txnCount}</Text>
        </AppPressable>
      ))}
    </View>
  );
}

function MatrixTable({
  columns,
  categoryRows,
  payeeRows,
  dimension,
  onPressCell,
}: {
  columns: readonly CashbackRatesColumn[];
  categoryRows: readonly CashbackRatesCategoryRow[];
  payeeRows: readonly CashbackRatesPayeeRow[];
  dimension: CashbackRatesDimension;
  onPressCell: (cell: CashbackRatesCellPress) => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [scrollAvail, setScrollAvail] = useState(0);
  const expandableIds = useMemo(
    () =>
      dimension === 'categories'
        ? categoryRows.filter((r) => r.subRows.length > 0).map((r) => r.categoryId)
        : [],
    [categoryRows, dimension],
  );
  const anyExpandable = expandableIds.length > 0;
  const allExpanded =
    anyExpandable && expandableIds.every((id) => expanded.has(id));

  const toggle = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setExpandAll = useCallback(
    (open: boolean) => {
      setExpanded(open ? new Set(expandableIds) : new Set());
    },
    [expandableIds],
  );

  const colWidths = fillColumnWidths(
    scrollAvail,
    columns.map(() => COL_W),
  );
  const scrollW = colWidths.reduce((sum, w) => sum + w, 0);
  const labelHeader = dimension === 'categories' ? 'Category' : 'Payee';
  const countLabel =
    dimension === 'categories'
      ? `${categoryRows.length} categor${categoryRows.length === 1 ? 'y' : 'ies'}`
      : `${payeeRows.length} payee${payeeRows.length === 1 ? '' : 's'}`;

  const pressCategory = (
    row: CashbackRatesCategoryRow,
    sub: CashbackRatesSubRow | null,
    column: CashbackRatesColumn,
    rate: CashbackRateUsage,
  ) => {
    onPressCell({
      accountIds: [column.accountId],
      accountName: column.accountName,
      percentBp: rate.percentBp,
      dimension: 'category',
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      subcategoryId: sub?.subcategoryId ?? null,
      subcategoryName: sub?.subcategoryName ?? null,
      payeeId: null,
      payeeName: null,
    });
  };

  const pressPayee = (
    row: CashbackRatesPayeeRow,
    column: CashbackRatesColumn,
    rate: CashbackRateUsage,
  ) => {
    onPressCell({
      accountIds: [column.accountId],
      accountName: column.accountName,
      percentBp: rate.percentBp,
      dimension: 'payee',
      categoryId: null,
      categoryName: null,
      subcategoryId: null,
      subcategoryName: null,
      payeeId: row.payeeId,
      payeeName: row.payeeName,
    });
  };

  const pressCategoryRow = (
    row: CashbackRatesCategoryRow,
    sub: CashbackRatesSubRow | null,
  ) => {
    onPressCell({
      accountIds: columns.map((c) => c.accountId),
      accountName: columnCaption(columns),
      percentBp: null,
      dimension: 'category',
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      subcategoryId: sub?.subcategoryId ?? null,
      subcategoryName: sub?.subcategoryName ?? null,
      payeeId: null,
      payeeName: null,
    });
  };

  const pressPayeeRow = (row: CashbackRatesPayeeRow) => {
    onPressCell({
      accountIds: columns.map((c) => c.accountId),
      accountName: columnCaption(columns),
      percentBp: null,
      dimension: 'payee',
      categoryId: null,
      categoryName: null,
      subcategoryId: null,
      subcategoryName: null,
      payeeId: row.payeeId,
      payeeName: row.payeeName,
    });
  };

  if (columns.length === 0) {
    return (
      <EmptyState
        icon="gift-outline"
        title="No cashback rates"
        body="No transactions with a cashback rate in this window. Set a rate on spends, or change the period / account."
      />
    );
  }

  return (
    <View style={styles.shell}>
      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <View style={[styles.flowDot, { backgroundColor: moneyFlow.income.solid }]} />
          <Text style={styles.toolbarMeta} numberOfLines={1}>
            {countLabel}
            {columns.length > 1 ? ` · ${columns.length} accounts` : ''}
          </Text>
        </View>
        {anyExpandable ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={
              allExpanded ? 'Collapse all subcategories' : 'Expand all subcategories'
            }
            onPress={() => setExpandAll(!allExpanded)}
            style={styles.toolbarAction}
          >
            <Ionicons
              name={allExpanded ? 'contract-outline' : 'expand-outline'}
              size={14}
              color={colors.primary}
            />
            <Text style={styles.toolbarActionLabel}>
              {allExpanded ? 'Collapse' : 'Expand'}
            </Text>
          </AppPressable>
        ) : null}
      </View>

      <View style={styles.tableRow}>
        <View style={styles.labelColumn}>
          <View style={[styles.labelHeader, styles.headerBand]}>
            <Text style={styles.labelHeaderText} numberOfLines={1}>
              {labelHeader}
            </Text>
          </View>
          {dimension === 'categories'
            ? categoryRows.map((cat, rowIndex) => {
                const open = expanded.has(cat.categoryId);
                const hasSubs = cat.subRows.length > 0;
                const h = rowHeight(cat.cells);
                const zebra = rowIndex % 2 === 1;
                const catLabel = (
                  <View
                    style={[
                      styles.labelRow,
                      styles.catLabelRow,
                      zebra && styles.zebraLabel,
                      { minHeight: h },
                    ]}
                  >
                    <View style={styles.catLabelMain}>
                      <Text style={styles.catName} numberOfLines={1}>
                        {cat.categoryIcon ? `${cat.categoryIcon} ` : ''}
                        {cat.categoryName}
                      </Text>
                      <Text style={styles.catMeta} numberOfLines={1}>
                        {hasSubs
                          ? `${txnCountCaption(cat.cells)} · ${cat.subRows.length} sub`
                          : txnCountCaption(cat.cells)}
                      </Text>
                    </View>
                    {hasSubs ? (
                      <Ionicons
                        name={open ? 'chevron-down' : 'chevron-forward'}
                        size={iconSize.chevron}
                        color={colors.textMuted}
                      />
                    ) : (
                      <View style={styles.catCaretSpacer} />
                    )}
                  </View>
                );
                return (
                  <View key={`lbl-${cat.categoryId}`}>
                    {hasSubs ? (
                      <AppPressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: open }}
                        accessibilityLabel={
                          open
                            ? `Collapse ${cat.categoryName}`
                            : `Expand ${cat.categoryName}`
                        }
                        onPress={() => toggle(cat.categoryId)}
                        style={styles.fullLabelHit}
                      >
                        {catLabel}
                      </AppPressable>
                    ) : (
                      <AppPressable
                        accessibilityRole="button"
                        accessibilityLabel={`Show ${cat.categoryName} transactions`}
                        onPress={() => pressCategoryRow(cat, null)}
                        style={styles.fullLabelHit}
                      >
                        {catLabel}
                      </AppPressable>
                    )}
                    {open
                      ? cat.subRows.map((sub) => (
                          <AppPressable
                            key={`lbl-sub-${sub.subcategoryId}`}
                            accessibilityRole="button"
                            accessibilityLabel={`Show ${sub.subcategoryName} transactions`}
                            onPress={() => pressCategoryRow(cat, sub)}
                            style={styles.fullLabelHit}
                          >
                            <View
                              style={[
                                styles.labelRow,
                                styles.subLabelRow,
                                { minHeight: rowHeight(sub.cells) },
                              ]}
                            >
                              <View style={styles.subAccent} />
                              <View style={styles.catLabelMain}>
                                <Text style={styles.subName} numberOfLines={1}>
                                  {sub.subcategoryIcon
                                    ? `${sub.subcategoryIcon} `
                                    : ''}
                                  {sub.subcategoryName}
                                </Text>
                                <Text style={styles.catMeta} numberOfLines={1}>
                                  {txnCountCaption(sub.cells)}
                                </Text>
                              </View>
                            </View>
                          </AppPressable>
                        ))
                      : null}
                  </View>
                );
              })
            : payeeRows.map((row, rowIndex) => (
                <AppPressable
                  key={`lbl-p-${row.payeeId}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${row.payeeName} transactions`}
                  onPress={() => pressPayeeRow(row)}
                  style={styles.fullLabelHit}
                >
                  <View
                    style={[
                      styles.labelRow,
                      styles.catLabelRow,
                      rowIndex % 2 === 1 && styles.zebraLabel,
                      { minHeight: rowHeight(row.cells) },
                    ]}
                  >
                    <View style={styles.catLabelMain}>
                      <Text style={styles.catName} numberOfLines={1}>
                        {row.payeeName}
                      </Text>
                      <Text style={styles.catMeta} numberOfLines={1}>
                        {txnCountCaption(row.cells)}
                      </Text>
                    </View>
                  </View>
                </AppPressable>
              ))}
        </View>

        <View
          style={styles.hScroll}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            setScrollAvail((prev) => (prev === w ? prev : w));
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            nestedScrollEnabled
            bounces
            contentContainerStyle={{ width: Math.max(scrollW, scrollAvail) }}
          >
          <View>
            <View style={[styles.headerAmountRow, styles.headerBand]}>
              {columns.map((col, i) => (
                <View
                  key={`h-${col.accountId}`}
                  style={[styles.colHeader, { width: colWidths[i] }]}
                >
                  <Text style={styles.colLabel} numberOfLines={2}>
                    {col.accountName}
                  </Text>
                </View>
              ))}
            </View>
            {dimension === 'categories'
              ? categoryRows.map((cat, rowIndex) => {
                  const open = expanded.has(cat.categoryId);
                  const h = rowHeight(cat.cells);
                  const zebra = rowIndex % 2 === 1;
                  return (
                    <View key={`amt-${cat.categoryId}`}>
                      <View
                        style={[
                          styles.amountRow,
                          styles.catAmountRow,
                          zebra && styles.zebraAmount,
                          { minHeight: h },
                        ]}
                      >
                        {columns.map((col, i) => (
                          <View
                            key={`c-${cat.categoryId}-${col.accountId}`}
                            style={[styles.amountCell, { width: colWidths[i] }]}
                          >
                            <RateStack
                              cell={cat.cells[i] ?? emptyCell(col.accountId)}
                              column={col}
                              onPress={(rate) => pressCategory(cat, null, col, rate)}
                            />
                          </View>
                        ))}
                      </View>
                      {open
                        ? cat.subRows.map((sub) => (
                            <View
                              key={`amt-sub-${sub.subcategoryId}`}
                              style={[
                                styles.amountRow,
                                styles.subAmountRow,
                                { minHeight: rowHeight(sub.cells) },
                              ]}
                            >
                              {columns.map((col, i) => (
                                <View
                                  key={`s-${sub.subcategoryId}-${col.accountId}`}
                                  style={[styles.amountCell, { width: colWidths[i] }]}
                                >
                                  <RateStack
                                    cell={sub.cells[i] ?? emptyCell(col.accountId)}
                                    column={col}
                                    onPress={(rate) =>
                                      pressCategory(cat, sub, col, rate)
                                    }
                                  />
                                </View>
                              ))}
                            </View>
                          ))
                        : null}
                    </View>
                  );
                })
              : payeeRows.map((row, rowIndex) => (
                  <View
                    key={`amt-p-${row.payeeId}`}
                    style={[
                      styles.amountRow,
                      styles.catAmountRow,
                      rowIndex % 2 === 1 && styles.zebraAmount,
                      { minHeight: rowHeight(row.cells) },
                    ]}
                  >
                    {columns.map((col, i) => (
                      <View
                        key={`p-${row.payeeId}-${col.accountId}`}
                        style={[styles.amountCell, { width: colWidths[i] }]}
                      >
                        <RateStack
                          cell={row.cells[i] ?? emptyCell(col.accountId)}
                          column={col}
                          onPress={(rate) => pressPayee(row, col, rate)}
                        />
                      </View>
                    ))}
                  </View>
                ))}
          </View>
        </ScrollView>
        </View>
      </View>
    </View>
  );
}

export function AnalysisCashbackRatesReport({
  report,
  categoryMasterScope,
  payeeMasterScope,
  windowRangeLabel,
  onPressCell,
}: Props) {
  const [dimension, setDimension] = useState<CashbackRatesDimension>(
    'categories',
  );
  const stacked =
    dimension === 'categories'
      ? categoryMasterScope === 'account_wise'
      : payeeMasterScope === 'account_wise';

  const slices = useMemo(() => {
    if (!stacked) return [{ key: 'all', title: null as string | null, slice: report }];
    return report.columns.map((col) => ({
      key: col.accountId,
      title: col.accountName,
      slice: cashbackRatesReportForAccount(report, col.accountId),
    }));
  }, [report, stacked]);

  const visibleSlices = useMemo(() => {
    return slices.filter((block) =>
      dimension === 'categories'
        ? block.slice.categoryRows.length > 0
        : block.slice.payeeRows.length > 0,
    );
  }, [slices, dimension]);

  const scopeNote = stacked
    ? dimension === 'categories'
      ? 'Account-wise categories · one block per card'
      : 'Account-wise payees · one block per card'
        : 'Accounts as columns · tap a % or a name for transactions';

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Cashback rates"
        subtitle={`${windowRangeLabel} · % used · ${scopeNote}`}
      />
      <FilterChipStrip
        chips={DIM_CHIPS}
        selectedKey={dimension}
        onSelect={(key) => {
          if (isDimension(key)) setDimension(key);
        }}
      />
      {report.columns.length === 0 || visibleSlices.length === 0 ? (
        <EmptyState
          icon="gift-outline"
          title="No cashback rates"
          body="No transactions with a cashback rate in this window. Set a rate on spends, or change the period / account."
        />
      ) : (
        visibleSlices.map((block) => (
          <View
            key={block.key}
            style={block.title ? styles.acctBlock : undefined}
          >
            {block.title ? (
              <Text style={styles.acctHead} numberOfLines={1}>
                {block.title}
              </Text>
            ) : null}
            <MatrixTable
              columns={block.slice.columns}
              categoryRows={block.slice.categoryRows}
              payeeRows={block.slice.payeeRows}
              dimension={dimension}
              onPressCell={onPressCell}
            />
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  acctBlock: { gap: space[6] },
  acctHead: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    paddingHorizontal: space[2],
  },
  shell: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: space[10],
    paddingVertical: space[8],
    backgroundColor: colors.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.strokeStrong,
  },
  toolbarLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
  },
  flowDot: { width: 8, height: 8, borderRadius: 2 },
  toolbarMeta: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  toolbarAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingVertical: space[4],
    paddingHorizontal: space[8],
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
  },
  toolbarActionLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.primary,
  },
  tableRow: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  labelColumn: {
    width: LABEL_W,
    borderRightWidth: 1,
    borderRightColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    zIndex: 2,
  },
  labelHeader: {
    height: HEADER_H,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space[10],
  },
  labelHeaderText: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  headerBand: {
    backgroundColor: colors.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.strokeStrong,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[10],
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  catLabelRow: { backgroundColor: colors.surface, gap: space[4] },
  zebraLabel: { backgroundColor: colors.surfaceAlt },
  catLabelMain: { flex: 1, minWidth: 0, gap: 2 },
  catName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    lineHeight: 16,
  },
  catMeta: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    lineHeight: 13,
  },
  catCaretSpacer: { width: 14 },
  fullLabelHit: { alignSelf: 'stretch' },
  subLabelRow: {
    backgroundColor: colors.background,
    paddingLeft: space[8],
    gap: space[6],
  },
  subAccent: {
    width: 3,
    height: 18,
    borderRadius: 2,
    flexShrink: 0,
    backgroundColor: colors.strokeStrong,
  },
  subName: {
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
    lineHeight: 15,
  },
  hScroll: { flex: 1 },
  headerAmountRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: HEADER_H,
  },
  colHeader: {
    width: COL_W,
    height: HEADER_H,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space[6],
  },
  colLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textPrimary,
    textAlign: 'center',
    width: '100%',
  },
  amountRow: { flexDirection: 'row', alignItems: 'stretch' },
  catAmountRow: {
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    backgroundColor: colors.surface,
  },
  zebraAmount: { backgroundColor: colors.surfaceAlt },
  subAmountRow: {
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    backgroundColor: colors.background,
  },
  amountCell: {
    width: COL_W,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space[4],
    paddingVertical: space[6],
  },
  rateStack: { alignItems: 'center', gap: space[4] },
  rateHit: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space[4],
    paddingVertical: space[2],
    paddingHorizontal: space[4],
    borderRadius: radii.sm,
  },
  pct: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.lg,
    color: moneyFlow.income.solid,
    lineHeight: 18,
  },
  cnt: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 12,
  },
  dash: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
