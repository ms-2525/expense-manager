/**
 * Categories report — cat × period matrix.
 * Sticky labels, scrollable periods, expandable subcats, sort + heat + totals.
 */

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type AnalysisFlow,
  type AnalysisWindow,
  type CategoryMatrixRow,
  type SubCategoryMatrixRow,
} from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  rgbaFromHex,
  space,
} from '@/ui/theme/tokens';

import { analysisFlowNoun } from './analysisFlowLabels';
import {
  ANALYSIS_MATRIX_COL_MIN_W,
  ANALYSIS_MATRIX_HEADER_H,
  ANALYSIS_MATRIX_LABEL_W,
} from './analysisMatrixChrome';
import { fillColumnWidths } from './analysisMatrixFill';
import type { AnalysisMatrixCellPress } from './analysisMatrixCell';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import type { MatrixCategoryOption } from './useAnalysis';

/** Min column widths — leftover space is shared; overflow still scrolls. */
const LABEL_W = ANALYSIS_MATRIX_LABEL_W;
const PERIOD_W = ANALYSIS_MATRIX_COL_MIN_W;
const TOTAL_W = 118;
const ROW_H = 54;
const HEADER_H = ANALYSIS_MATRIX_HEADER_H;
const FOOTER_H = 48;
const CELL_PAD_H = space[6];

type SortKey =
  | { kind: 'name' }
  | { kind: 'period'; index: number }
  | { kind: 'total' };

type SortDir = 'asc' | 'desc';
type SortState = { key: SortKey; dir: SortDir };

const DEFAULT_SORT: SortState = { key: { kind: 'period', index: 0 }, dir: 'desc' };

function sortKeyEquals(a: SortKey, b: SortKey): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'period' && b.kind === 'period') return a.index === b.index;
  return true;
}

function defaultDirForKey(key: SortKey): SortDir {
  return key.kind === 'name' ? 'asc' : 'desc';
}

function amountForSort(
  row: { amounts: number[]; rowTotal: number },
  key: SortKey,
): number {
  if (key.kind === 'total') return row.rowTotal;
  if (key.kind === 'period') return row.amounts[key.index] ?? 0;
  return 0;
}

function sortMatrixRows(
  rows: readonly CategoryMatrixRow[],
  sort: SortState,
): CategoryMatrixRow[] {
  const mul = sort.dir === 'asc' ? 1 : -1;
  const sorted = rows.slice().sort((a, b) => {
    if (sort.key.kind === 'name') {
      return (
        mul *
        a.categoryName.localeCompare(b.categoryName, undefined, {
          sensitivity: 'base',
        })
      );
    }
    const diff = amountForSort(a, sort.key) - amountForSort(b, sort.key);
    if (diff !== 0) return mul * diff;
    return a.categoryName.localeCompare(b.categoryName, undefined, {
      sensitivity: 'base',
    });
  });

  return sorted.map((row) => {
    if (row.subRows.length <= 1 || sort.key.kind === 'name') return row;
    const subRows = row.subRows.slice().sort((a, b) => {
      const diff = amountForSort(a, sort.key) - amountForSort(b, sort.key);
      if (diff !== 0) return mul * diff;
      return a.subcategoryName.localeCompare(b.subcategoryName, undefined, {
        sensitivity: 'base',
      });
    });
    return { ...row, subRows };
  });
}

function sortIndicator(
  active: boolean,
  dir: SortDir,
): keyof typeof Ionicons.glyphMap | null {
  if (!active) return null;
  return dir === 'asc' ? 'caret-up' : 'caret-down';
}

/** Soft cell wash from amount vs column max (scan heat, not a second chart). */
function heatHex(flow: AnalysisFlow, amount: number): string {
  if (flow === 'income' || (flow === 'all' && amount > 0)) {
    return moneyFlow.income.solid;
  }
  if (flow === 'all' && amount < 0) {
    return moneyFlow.expense.solid;
  }
  if (flow === 'transfer') return moneyFlow.transfer.solid;
  if (flow === 'investment') return colors.accentOrange;
  return moneyFlow.expense.solid;
}

function heatBackground(
  amount: number,
  columnMax: number,
  flow: AnalysisFlow,
): string | undefined {
  const mag = Math.abs(amount);
  if (mag <= 0 || columnMax <= 0) return undefined;
  const t = Math.min(1, mag / columnMax);
  const alpha = 0.05 + t * 0.22;
  return rgbaFromHex(heatHex(flow, amount), alpha, 3);
}

function sharePct(part: number, whole: number): number {
  const p = Math.abs(part);
  const w = Math.abs(whole);
  if (w <= 0 || p <= 0) return 0;
  return Math.round((p / w) * 100);
}

type Props = {
  matrix: CategoryMatrixRow[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  flow: AnalysisFlow;
  periodCount: number;
  categoryOptions: MatrixCategoryOption[];
  matrixCategoryId: string | null;
  onCellPress: (cell: AnalysisMatrixCellPress) => void;
  /** Heat + header styling override (investments inflow pill → green). */
  displayFlow?: AnalysisFlow;
};

export function AnalysisMatrix({
  matrix,
  window,
  currencySymbol,
  amountDisplayFormat,
  flow,
  periodCount,
  categoryOptions,
  matrixCategoryId,
  onCellPress,
  displayFlow,
}: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [scrollAvail, setScrollAvail] = useState(0);
  const periods = window.periods;
  const styleFlow = displayFlow ?? flow;
  // Domain matrix amounts are already Global cash-flow signed — display as-is.
  const labelHeader =
    styleFlow === 'income'
      ? 'Income cat'
      : styleFlow === 'transfer'
        ? 'Transfer'
        : styleFlow === 'investment'
          ? 'Investment'
          : styleFlow === 'all'
            ? 'All types'
            : 'Category';
  const flowSolid =
    styleFlow === 'income'
      ? moneyFlow.income.solid
      : styleFlow === 'transfer'
        ? moneyFlow.transfer.solid
        : styleFlow === 'investment'
          ? colors.accentOrange
          : styleFlow === 'all'
            ? colors.primaryInk
            : moneyFlow.expense.solid;

  const selectedCategory =
    matrixCategoryId == null
      ? null
      : categoryOptions.find((c) => c.id === matrixCategoryId) ?? null;

  /** When chrome filters to one category, open its subcats automatically. */
  useEffect(() => {
    if (matrixCategoryId == null) return;
    setExpanded(new Set([matrixCategoryId]));
  }, [matrixCategoryId]);

  const effectiveSort = useMemo((): SortState => {
    if (sort.key.kind === 'period' && sort.key.index >= periods.length) {
      return { key: { kind: 'period', index: 0 }, dir: 'desc' };
    }
    return sort;
  }, [sort, periods.length]);

  const sortedMatrix = useMemo(
    () => sortMatrixRows(matrix, effectiveSort),
    [matrix, effectiveSort],
  );

  const columnMax = useMemo(() => {
    const maxes = periods.map((_, i) =>
      Math.max(0, ...matrix.map((r) => Math.abs(r.amounts[i] ?? 0))),
    );
    const totalMax = Math.max(0, ...matrix.map((r) => Math.abs(r.rowTotal)));
    return { periods: maxes, total: totalMax };
  }, [matrix, periods]);

  const columnTotals = useMemo(() => {
    const periodSums = periods.map((_, i) =>
      matrix.reduce((s, r) => s + (r.amounts[i] ?? 0), 0),
    );
    const grand = matrix.reduce((s, r) => s + r.rowTotal, 0);
    return { periods: periodSums, grand };
  }, [matrix, periods]);

  const expandableIds = useMemo(
    () => matrix.filter((r) => r.subRows.length > 0).map((r) => r.categoryId),
    [matrix],
  );
  const anyExpandable = expandableIds.length > 0;
  const allExpanded =
    anyExpandable && expandableIds.every((id) => expanded.has(id));

  const selectSort = (key: SortKey) => {
    setSort((prev) => {
      if (sortKeyEquals(prev.key, key)) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      return { key, dir: defaultDirForKey(key) };
    });
  };

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const setExpandAll = (open: boolean) => {
    setExpanded(open ? new Set(expandableIds) : new Set());
  };

  const colWidths = fillColumnWidths(
    scrollAvail,
    [...periods.map(() => PERIOD_W), TOTAL_W],
  );
  const periodWs = colWidths.slice(0, -1);
  const totalW = colWidths[colWidths.length - 1] ?? TOTAL_W;
  const scrollContentW = colWidths.reduce((sum, w) => sum + w, 0);
  const nameActive = effectiveSort.key.kind === 'name';
  const totalActive = effectiveSort.key.kind === 'total';
  const nameCaret = sortIndicator(nameActive, effectiveSort.dir);
  const totalCaret = sortIndicator(totalActive, effectiveSort.dir);

  const renderAmount = (
    amt: number,
    opts: {
      key: string;
      onPress: (() => void) | null;
      width: number;
      isTotal?: boolean;
      isSub?: boolean;
      isFooter?: boolean;
      heatMax?: number;
      shareOfGrand?: number | null;
      emphasize?: boolean;
    },
  ) => {
    // Form-signed: refund nets can be negative — still a real amount to show.
    const isZero = amt === 0;
    const heat =
      !isZero && opts.heatMax != null && !opts.isFooter
        ? heatBackground(amt, opts.heatMax, styleFlow)
        : undefined;
    const shellStyle = [
      styles.amountCell,
      { width: opts.width },
      opts.isTotal && styles.totalCell,
      opts.isSub && styles.subAmountCell,
      opts.isFooter && styles.footerAmountCell,
      opts.emphasize && styles.newestPeriodCell,
      heat ? { backgroundColor: heat } : null,
    ];

    if (isZero) {
      return (
        <View key={opts.key} style={shellStyle}>
          <Text style={styles.zeroText}>—</Text>
        </View>
      );
    }

    const body = (
      <View style={styles.amountInner}>
        <MoneyText
          minor={amt}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          size="md"
          numberOfLines={1}
          style={[
            styles.amountText,
            opts.isFooter && styles.footerAmountText,
            opts.isTotal && styles.totalAmountText,
          ]}
        />
        {opts.shareOfGrand != null && opts.shareOfGrand > 0 ? (
          <Text style={styles.shareText}>{opts.shareOfGrand}%</Text>
        ) : null}
      </View>
    );

    if (!opts.onPress) {
      return (
        <View key={opts.key} style={shellStyle}>
          {body}
        </View>
      );
    }

    return (
      <AppPressable
        key={opts.key}
        accessibilityRole="button"
        accessibilityLabel="View transactions for amount"
        style={shellStyle}
        onPress={opts.onPress}
      >
        {body}
      </AppPressable>
    );
  };

  return (
    <View style={styles.container}>
      <AnalysisReportHeader
        title={labelHeader}
        subtitle="Sort columns · expand for subcategories · tap an amount for transactions"
      />

      {sortedMatrix.length === 0 ? (
        <EmptyState
          icon="grid-outline"
          title="No amounts"
          body={
            selectedCategory
              ? `No ${analysisFlowNoun(flow)} for ${selectedCategory.name} in this window. Try another category or period.`
              : `No ${analysisFlowNoun(flow)} in this window. Change the period, account, or type filter.`
          }
        />
      ) : (
        <View style={styles.shell}>
          {/* Meta toolbar */}
          <View style={styles.toolbar}>
            <View style={styles.toolbarLeft}>
              <View style={[styles.flowDot, { backgroundColor: flowSolid }]} />
              <Text style={styles.toolbarMeta} numberOfLines={1}>
                {sortedMatrix.length} categor
                {sortedMatrix.length === 1 ? 'y' : 'ies'}
                {' · '}
                {periodCount} period{periodCount !== 1 ? 's' : ''}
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
                  color={colors.primaryInk}
                />
                <Text style={styles.toolbarActionLabel}>
                  {allExpanded ? 'Collapse' : 'Expand'}
                </Text>
              </AppPressable>
            ) : null}
          </View>

          <View style={styles.tableRow}>
            {/* Left: sticky labels */}
            <View style={styles.labelColumn}>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`Sort by ${labelHeader}`}
                accessibilityState={{ selected: nameActive }}
                onPress={() => selectSort({ kind: 'name' })}
                style={[
                  styles.labelHeader,
                  styles.headerBand,
                  nameActive && styles.headerActive,
                ]}
              >
                <View style={styles.headerLabelInner}>
                  <Text style={styles.labelHeaderText} numberOfLines={1}>
                    {labelHeader}
                  </Text>
                  <Ionicons
                    name={nameCaret ?? 'swap-vertical'}
                    size={12}
                    color={nameCaret ? colors.primaryInk : colors.textMuted}
                  />
                </View>
              </AppPressable>

              {sortedMatrix.map((cat, rowIndex) => {
                const open = expanded.has(cat.categoryId);
                const hasSubs = cat.subRows.length > 0;
                const zebra = rowIndex % 2 === 1;
                const share = sharePct(cat.rowTotal, columnTotals.grand);

                const catLabel = (
                  <View
                    style={[
                      styles.labelRow,
                      styles.catLabelRow,
                      zebra && styles.zebraLabel,
                      open && styles.catLabelRowOpen,
                    ]}
                  >
                    <View style={styles.catLabelMain}>
                      <Text style={styles.catName} numberOfLines={1}>
                        {cat.categoryIcon ? `${cat.categoryIcon} ` : ''}
                        {cat.categoryName}
                      </Text>
                      <Text style={styles.catMeta} numberOfLines={1}>
                        {hasSubs
                          ? `${cat.subRows.length} sub · ${share}% of total`
                          : `${share}% of total`}
                      </Text>
                    </View>
                    {hasSubs ? (
                      <Ionicons
                        name={open ? 'chevron-down' : 'chevron-forward'}
                        size={iconSize.chevron}
                        color={colors.textMuted}
                        style={styles.catCaret}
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
                      >
                        {catLabel}
                      </AppPressable>
                    ) : (
                      catLabel
                    )}
                    {open
                      ? cat.subRows.map((sub) => (
                          <View
                            key={`lbl-sub-${sub.subcategoryId}`}
                            style={[styles.labelRow, styles.subLabelRow]}
                          >
                            <View style={styles.subAccent} />
                            <Text style={styles.subName} numberOfLines={1}>
                              {sub.subcategoryIcon
                                ? `${sub.subcategoryIcon} `
                                : ''}
                              {sub.subcategoryName}
                            </Text>
                          </View>
                        ))
                      : null}
                  </View>
                );
              })}

              {/* Footer label */}
              <View style={[styles.labelRow, styles.footerLabelRow]}>
                <Text style={styles.footerLabelText} numberOfLines={1}>
                  All categories
                </Text>
              </View>
            </View>

            {/* Right: periods + total */}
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
                contentContainerStyle={{
                  width: Math.max(scrollContentW, scrollAvail),
                }}
              >
              <View>
                <View style={[styles.headerAmountRow, styles.headerBand]}>
                  {periods.map((p, i) => {
                    const active =
                      effectiveSort.key.kind === 'period' &&
                      effectiveSort.key.index === i;
                    const caret = sortIndicator(active, effectiveSort.dir);
                    const isNewest = i === 0;
                    return (
                      <AppPressable
                        key={`h-${i}`}
                        accessibilityRole="button"
                        accessibilityLabel={`Sort by ${p.label}`}
                        accessibilityState={{ selected: active }}
                        onPress={() => selectSort({ kind: 'period', index: i })}
                        style={[
                          styles.periodHeader,
                          { width: periodWs[i] },
                          isNewest && styles.newestPeriodHeader,
                          active && styles.headerActive,
                        ]}
                      >
                        <View style={styles.periodHeaderTop}>
                          <Text style={styles.periodLabel} numberOfLines={1}>
                            {p.label}
                          </Text>
                          {caret ? (
                            <Ionicons
                              name={caret}
                              size={12}
                              color={colors.primaryInk}
                            />
                          ) : isNewest ? (
                            <View
                              style={[
                                styles.newestDot,
                                { backgroundColor: flowSolid },
                              ]}
                            />
                          ) : null}
                        </View>
                        <Text style={styles.periodRange} numberOfLines={1}>
                          {p.range}
                        </Text>
                      </AppPressable>
                    );
                  })}
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Sort by total"
                    accessibilityState={{ selected: totalActive }}
                    onPress={() => selectSort({ kind: 'total' })}
                    style={[
                      styles.periodHeader,
                      styles.totalHeader,
                      { width: totalW },
                      totalActive && styles.headerActive,
                    ]}
                  >
                    <View style={styles.periodHeaderTop}>
                      <Text style={styles.periodLabel}>Total</Text>
                      {totalCaret ? (
                        <Ionicons
                          name={totalCaret}
                          size={12}
                          color={colors.primaryInk}
                        />
                      ) : null}
                    </View>
                    <Text style={styles.periodRange} numberOfLines={1}>
                      all {periodCount}
                    </Text>
                  </AppPressable>
                </View>

                {sortedMatrix.map((cat, rowIndex) => {
                  const open = expanded.has(cat.categoryId);
                  const zebra = rowIndex % 2 === 1;
                  const share = sharePct(cat.rowTotal, columnTotals.grand);
                  return (
                    <View key={`amt-${cat.categoryId}`}>
                      <View
                        style={[
                          styles.amountRow,
                          styles.catAmountRow,
                          zebra && styles.zebraAmount,
                          open && styles.catAmountRowOpen,
                        ]}
                      >
                        {cat.amounts.map((amt, pi) =>
                          renderAmount(amt, {
                            key: `${cat.categoryId}-${pi}`,
                            width: periodWs[pi] ?? PERIOD_W,
                            onPress: () =>
                              onCellPress({
                                categoryId: cat.categoryId,
                                categoryName: cat.categoryName,
                                subcategoryId: null,
                                subcategoryName: null,
                                periodLabel: periods[pi]!.label,
                              }),
                            heatMax: columnMax.periods[pi],
                            emphasize: pi === 0,
                          }),
                        )}
                        {renderAmount(cat.rowTotal, {
                          key: `${cat.categoryId}-tot`,
                          width: totalW,
                          onPress: null,
                          isTotal: true,
                          heatMax: columnMax.total,
                          shareOfGrand: share,
                        })}
                      </View>
                      {open
                        ? cat.subRows.map((sub: SubCategoryMatrixRow) => (
                            <View
                              key={`amt-sub-${sub.subcategoryId}`}
                              style={[styles.amountRow, styles.subAmountRow]}
                            >
                              {sub.amounts.map((amt, pi) =>
                                renderAmount(amt, {
                                  key: `${sub.subcategoryId}-${pi}`,
                                  width: periodWs[pi] ?? PERIOD_W,
                                  onPress: () =>
                                    onCellPress({
                                      categoryId: cat.categoryId,
                                      categoryName: cat.categoryName,
                                      subcategoryId: sub.subcategoryId,
                                      subcategoryName: sub.subcategoryName,
                                      periodLabel: periods[pi]!.label,
                                    }),
                                  isSub: true,
                                  heatMax: columnMax.periods[pi],
                                  emphasize: pi === 0,
                                }),
                              )}
                              {renderAmount(sub.rowTotal, {
                                key: `${sub.subcategoryId}-tot`,
                                width: totalW,
                                onPress: null,
                                isTotal: true,
                                isSub: true,
                                heatMax: columnMax.total,
                                shareOfGrand: sharePct(
                                  sub.rowTotal,
                                  columnTotals.grand,
                                ),
                              })}
                            </View>
                          ))
                        : null}
                    </View>
                  );
                })}

                {/* Column totals footer */}
                <View style={[styles.amountRow, styles.footerAmountRow]}>
                  {columnTotals.periods.map((amt, pi) =>
                    renderAmount(amt, {
                      key: `footer-${pi}`,
                      width: periodWs[pi] ?? PERIOD_W,
                      onPress: null,
                      isFooter: true,
                      emphasize: pi === 0,
                    }),
                  )}
                  {renderAmount(columnTotals.grand, {
                    key: 'footer-tot',
                    width: totalW,
                    onPress: null,
                    isTotal: true,
                    isFooter: true,
                    shareOfGrand: columnTotals.grand > 0 ? 100 : null,
                  })}
                </View>
              </View>
            </ScrollView>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: space[2],
    gap: space[6],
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
  flowDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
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
    color: colors.primaryInk,
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },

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
  headerLabelInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelHeaderText: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  headerActive: {
    backgroundColor: colors.primarySoft,
  },
  periodHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    width: '100%',
  },
  labelRow: {
    height: ROW_H,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[10],
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  catLabelRow: {
    backgroundColor: colors.surface,
    gap: space[4],
  },
  catLabelRowOpen: {
    borderBottomColor: colors.strokeStrong,
  },
  zebraLabel: {
    backgroundColor: colors.surfaceAlt,
  },
  catLabelMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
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
  catCaret: {
    marginLeft: 2,
  },
  catCaretSpacer: {
    width: 14,
  },
  subLabelRow: {
    backgroundColor: colors.background,
    paddingLeft: space[8],
    gap: space[6],
  },
  subAccent: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.strokeStrong,
  },
  subName: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
    lineHeight: 15,
  },
  footerLabelRow: {
    height: FOOTER_H,
    backgroundColor: colors.surfaceHighlight,
    borderTopWidth: 1.5,
    borderTopColor: colors.strokeStrong,
  },
  footerLabelText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  hScroll: {
    flex: 1,
  },
  headerBand: {
    backgroundColor: colors.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.strokeStrong,
  },
  headerAmountRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: HEADER_H,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: ROW_H,
  },
  catAmountRow: {
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    backgroundColor: colors.surface,
  },
  catAmountRowOpen: {},
  zebraAmount: {
    backgroundColor: colors.surfaceAlt,
  },
  subAmountRow: {
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    backgroundColor: colors.background,
  },
  footerAmountRow: {
    height: FOOTER_H,
    borderTopWidth: 1.5,
    borderTopColor: colors.strokeStrong,
    backgroundColor: colors.surfaceHighlight,
  },

  periodHeader: {
    width: PERIOD_W,
    height: HEADER_H,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: CELL_PAD_H,
  },
  newestPeriodHeader: {
    borderLeftWidth: 0,
  },
  totalHeader: {
    width: TOTAL_W,
    backgroundColor: colors.surfaceHighlight,
    borderLeftWidth: 1,
    borderLeftColor: colors.strokeStrong,
  },
  periodLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textPrimary,
    textAlign: 'center',
    flexShrink: 1,
  },
  periodRange: {
    marginTop: 2,
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    textAlign: 'center',
    width: '100%',
    lineHeight: 12,
  },
  newestDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },

  amountCell: {
    width: PERIOD_W,
    height: ROW_H,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: CELL_PAD_H,
  },
  newestPeriodCell: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.stroke,
  },
  totalCell: {
    width: TOTAL_W,
    backgroundColor: colors.surfaceHighlight,
    borderLeftWidth: 1,
    borderLeftColor: colors.strokeStrong,
  },
  subAmountCell: {
    // heat may override; keep base transparent for sub zebra inheritance
  },
  footerAmountCell: {
    height: FOOTER_H,
  },
  amountInner: {
    alignItems: 'flex-end',
    gap: 1,
    maxWidth: '100%',
  },
  amountText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    letterSpacing: -0.15,
    textAlign: 'right',
  },
  totalAmountText: {
    fontSize: fontSize.md,
  },
  footerAmountText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
  },
  shareText: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    textAlign: 'right',
  },
  zeroText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.md,
    color: colors.textMuted,
    textAlign: 'right',
    opacity: 0.55,
  },
});
