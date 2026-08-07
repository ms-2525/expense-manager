import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  ANALYSIS_PERIOD_COUNT_MAX,
  ANALYSIS_PERIOD_COUNT_MIN,
  type AnalysisWindow,
  type CategoryMatrixRow,
  type SubCategoryMatrixRow,
} from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { MoneyText } from '@/ui/components/MoneyText';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { AnalysisCategoryFilter } from './AnalysisCategoryFilter';
import type { MatrixCategoryOption } from './useAnalysis';

/** Fixed column widths — scroll horizontally so amounts stay readable. */
const LABEL_W = 132;
const PERIOD_W = 112;
const TOTAL_W = 112;
const ROW_H = 44;
const HEADER_H = 42;
const CELL_PAD_H = space[6];
/** Category / period chrome — dense labels stay compact. */
const MATRIX_FS = fontSize['2xs'];
/** Period amounts — larger than labels so figures are readable. */
const AMOUNT_FS = fontSize.md; // 13

const PERIOD_COUNT_OPTIONS = Array.from(
  { length: ANALYSIS_PERIOD_COUNT_MAX - ANALYSIS_PERIOD_COUNT_MIN + 1 },
  (_, i) => ANALYSIS_PERIOD_COUNT_MIN + i,
);

/** Which column drives row order. */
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

/** First tap defaults: name A→Z; amounts largest→smallest. */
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
    // Stable-ish tie-break by name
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

type Props = {
  matrix: CategoryMatrixRow[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  flow: 'expense' | 'income';
  periodCount: number;
  onPeriodCountChange: (n: number) => void;
  categoryOptions: MatrixCategoryOption[];
  matrixCategoryId: string | null;
  onMatrixCategoryChange: (categoryId: string | null) => void;
  onCellPress: (cat: string, sub: string | null, periodLabel: string) => void;
};

export function AnalysisMatrix({
  matrix,
  window,
  currencySymbol,
  amountDisplayFormat,
  flow,
  periodCount,
  onPeriodCountChange,
  categoryOptions,
  matrixCategoryId,
  onMatrixCategoryChange,
  onCellPress,
}: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [periodOpen, setPeriodOpen] = useState(false);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const periods = window.periods;
  const sign = flow === 'expense' ? -1 : 1;
  const labelHeader = flow === 'expense' ? 'Category' : 'Income cat';

  const selectedCategory =
    matrixCategoryId == null
      ? null
      : categoryOptions.find((c) => c.id === matrixCategoryId) ?? null;

  /** Clamp period sort index if user reduced period count. */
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

  const scrollContentW = periods.length * PERIOD_W + TOTAL_W;
  const nameActive = effectiveSort.key.kind === 'name';
  const totalActive = effectiveSort.key.kind === 'total';
  const nameCaret = sortIndicator(nameActive, effectiveSort.dir);
  const totalCaret = sortIndicator(totalActive, effectiveSort.dir);

  const renderAmount = (
    amt: number,
    opts: {
      key: string;
      onPress: (() => void) | null;
      isTotal?: boolean;
      isSub?: boolean;
    },
  ) => {
    const isZero = amt <= 0;
    const shellStyle = [
      styles.amountCell,
      opts.isTotal && styles.totalCell,
      opts.isSub && styles.subAmountCell,
    ];

    if (isZero) {
      return (
        <View key={opts.key} style={shellStyle}>
          <Text style={styles.zeroText}>—</Text>
        </View>
      );
    }

    const body = (
      <MoneyText
        minor={amt * sign}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        size="md"
        numberOfLines={1}
        style={styles.amountText}
      />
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
      <AnalysisCategoryFilter
        options={categoryOptions}
        categoryId={matrixCategoryId}
        onChange={onMatrixCategoryChange}
        sheetHint="Show one category in the matrix, or all."
      />

      {/* Title row + period-count control */}
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{labelHeader}</Text>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Show ${periodCount} periods`}
          onPress={() => setPeriodOpen(true)}
          style={styles.periodBtn}
        >
          <Ionicons name="options-outline" size={16} color={colors.primaryBright} />
          <Text style={styles.periodBtnLabel}>
            {periodCount} period{periodCount !== 1 ? 's' : ''}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
        </AppPressable>
      </View>

      <Subtext style={styles.hintTop}>
        Tap headers to sort · expand category · scroll sideways · tap amount for
        transactions
      </Subtext>

      {sortedMatrix.length === 0 ? (
        <Text style={styles.empty}>
          {selectedCategory
            ? `No ${flow} amounts for ${selectedCategory.name} in this window.`
            : `No ${flow} transactions in this window.`}
        </Text>
      ) : (
        <View style={styles.shell}>
          <View style={styles.tableRow}>
            {/* Left: labels (fixed) */}
            <View style={styles.labelColumn}>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`Sort by ${labelHeader}`}
                accessibilityState={{ selected: nameActive }}
                onPress={() => selectSort({ kind: 'name' })}
                style={[styles.labelHeader, styles.headerBand, nameActive && styles.headerActive]}
              >
                <View style={styles.headerLabelInner}>
                  <Text style={styles.labelHeaderText} numberOfLines={1}>
                    {labelHeader}
                  </Text>
                  {nameCaret ? (
                    <Ionicons
                      name={nameCaret}
                      size={12}
                      color={colors.primaryBright}
                    />
                  ) : (
                    <Ionicons
                      name="swap-vertical"
                      size={12}
                      color={colors.textMuted}
                    />
                  )}
                </View>
              </AppPressable>

              {sortedMatrix.map((cat) => {
                const open = expanded.has(cat.categoryId);
                const hasSubs = cat.subRows.length > 0;
                const catLabel = (
                  <View style={[styles.labelRow, styles.catLabelRow]}>
                    <Text style={styles.catName} numberOfLines={2}>
                      {cat.categoryIcon ? `${cat.categoryIcon} ` : ''}
                      {cat.categoryName}
                    </Text>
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
                            <Text style={styles.subName} numberOfLines={2}>
                              {sub.subcategoryIcon ? `${sub.subcategoryIcon} ` : ''}
                              {sub.subcategoryName}
                            </Text>
                          </View>
                        ))
                      : null}
                  </View>
                );
              })}
            </View>

            {/* Right: periods + total (horizontal scroll) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator
              nestedScrollEnabled
              bounces
              style={styles.hScroll}
              contentContainerStyle={{ width: scrollContentW }}
            >
              <View>
                <View style={[styles.headerAmountRow, styles.headerBand]}>
                  {periods.map((p, i) => {
                    const active =
                      effectiveSort.key.kind === 'period' &&
                      effectiveSort.key.index === i;
                    const caret = sortIndicator(active, effectiveSort.dir);
                    return (
                      <AppPressable
                        key={`h-${i}`}
                        accessibilityRole="button"
                        accessibilityLabel={`Sort by ${p.label}`}
                        accessibilityState={{ selected: active }}
                        onPress={() => selectSort({ kind: 'period', index: i })}
                        style={[
                          styles.periodHeader,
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
                              color={colors.primaryBright}
                            />
                          ) : null}
                        </View>
                        <Text style={styles.periodRange} numberOfLines={2}>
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
                      totalActive && styles.headerActive,
                    ]}
                  >
                    <View style={styles.periodHeaderTop}>
                      <Text style={styles.periodLabel}>Total</Text>
                      {totalCaret ? (
                        <Ionicons
                          name={totalCaret}
                          size={12}
                          color={colors.primaryBright}
                        />
                      ) : null}
                    </View>
                    <Text style={styles.periodRange} numberOfLines={1}>
                      {periodCount} period{periodCount !== 1 ? 's' : ''}
                    </Text>
                  </AppPressable>
                </View>

                {sortedMatrix.map((cat) => {
                  const open = expanded.has(cat.categoryId);
                  return (
                    <View key={`amt-${cat.categoryId}`}>
                      <View style={[styles.amountRow, styles.catAmountRow]}>
                        {cat.amounts.map((amt, pi) =>
                          renderAmount(amt, {
                            key: `${cat.categoryId}-${pi}`,
                            onPress: () =>
                              onCellPress(
                                cat.categoryName,
                                null,
                                periods[pi]!.label,
                              ),
                          }),
                        )}
                        {renderAmount(cat.rowTotal, {
                          key: `${cat.categoryId}-tot`,
                          onPress: null,
                          isTotal: true,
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
                                  onPress: () =>
                                    onCellPress(
                                      cat.categoryName,
                                      sub.subcategoryName,
                                      periods[pi]!.label,
                                    ),
                                  isSub: true,
                                }),
                              )}
                              {renderAmount(sub.rowTotal, {
                                key: `${sub.subcategoryId}-tot`,
                                onPress: null,
                                isTotal: true,
                                isSub: true,
                              })}
                            </View>
                          ))
                        : null}
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      )}

      <Text style={styles.hintBottom}>
        {flow === 'expense' ? 'Expense' : 'Income'} · empty cells show — · headers
        sort
      </Text>

      <CenteredOverlay
        visible={periodOpen}
        onDismiss={() => setPeriodOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Periods to show</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Last N {window.grain} columns in the matrix (1–12).
        </Text>
        {PERIOD_COUNT_OPTIONS.map((n) => {
          const selected = periodCount === n;
          return (
            <AppPressable
              key={n}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                onPeriodCountChange(n);
                setPeriodOpen(false);
              }}
              style={[
                selectSheetStyles.sheetRow,
                selected && selectSheetStyles.sheetRowSelected,
              ]}
            >
              <Text
                style={[
                  selectSheetStyles.sheetRowLabel,
                  selected && selectSheetStyles.sheetRowLabelSelected,
                ]}
              >
                {n} period{n !== 1 ? 's' : ''}
              </Text>
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={20}
                  color={colors.primaryBright}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
      </CenteredOverlay>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: space[2],
    gap: space[4],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    minHeight: 32,
  },
  sectionTitle: {
    ...textStyles.titleAboveSubtext,
    flex: 1,
  },
  periodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingHorizontal: space[10],
    paddingVertical: space[6],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  periodBtnLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  empty: {
    ...textStyles.subtext,
    fontSize: MATRIX_FS,
    textAlign: 'center',
    paddingVertical: space[24],
  },
  hintTop: {
    paddingHorizontal: space[2],
    fontSize: MATRIX_FS,
  },
  hintBottom: {
    fontFamily: fonts.regular,
    fontSize: MATRIX_FS,
    color: colors.textMuted,
    lineHeight: 14,
    paddingHorizontal: space[2],
  },

  shell: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    justifyContent: 'flex-end',
    paddingBottom: space[6],
    paddingHorizontal: space[8],
  },
  headerLabelInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  labelHeaderText: {
    fontFamily: fonts.bold,
    fontSize: MATRIX_FS,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  headerActive: {
    backgroundColor: colors.primarySoft,
  },
  periodHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    width: '100%',
  },
  labelRow: {
    height: ROW_H,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[8],
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  catLabelRow: {
    backgroundColor: colors.surface,
  },
  subLabelRow: {
    backgroundColor: colors.surfaceAlt,
    paddingLeft: space[12],
  },
  catName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: MATRIX_FS,
    color: colors.textPrimary,
    lineHeight: 14,
  },
  subName: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: MATRIX_FS,
    color: colors.textSoft,
    lineHeight: 14,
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
  subAmountRow: {
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    backgroundColor: colors.surfaceAlt,
  },

  periodHeader: {
    width: PERIOD_W,
    height: HEADER_H,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: CELL_PAD_H,
    paddingBottom: space[4],
  },
  totalHeader: {
    width: TOTAL_W,
    backgroundColor: colors.surfaceHighlight,
    borderLeftWidth: 1,
    borderLeftColor: colors.strokeStrong,
  },
  periodLabel: {
    fontFamily: fonts.bold,
    fontSize: MATRIX_FS,
    color: colors.textPrimary,
    textAlign: 'center',
    width: '100%',
  },
  periodRange: {
    marginTop: 1,
    fontFamily: fonts.medium,
    fontSize: MATRIX_FS,
    color: colors.textMuted,
    textAlign: 'center',
    width: '100%',
    lineHeight: 13,
  },

  amountCell: {
    width: PERIOD_W,
    height: ROW_H,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: CELL_PAD_H,
  },
  totalCell: {
    width: TOTAL_W,
    backgroundColor: colors.surfaceHighlight,
    borderLeftWidth: 1,
    borderLeftColor: colors.strokeStrong,
  },
  subAmountCell: {
    backgroundColor: 'transparent',
  },
  amountText: {
    fontFamily: fonts.bold,
    fontSize: AMOUNT_FS,
    letterSpacing: -0.1,
    textAlign: 'right',
  },
  zeroText: {
    fontFamily: fonts.medium,
    fontSize: AMOUNT_FS,
    color: colors.textMuted,
    textAlign: 'right',
    width: '100%',
  },
});
