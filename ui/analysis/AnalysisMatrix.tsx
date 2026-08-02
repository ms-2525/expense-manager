import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { formatMoneyMinor } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import type { CategoryMatrixRow } from '@/domain/analysis';

type Props = {
  state: ReturnType<typeof useAnalysis>['state'];
  data: ReturnType<typeof useAnalysis>['data'];
  matrix: ReturnType<typeof useAnalysis>['matrix'];
  onCellPress: (cat: string, sub: string | null, period: string) => void;
};

function moneyAbs(minor: number, symbol: string): string {
  if (!minor) return '';
  return formatMoneyMinor(minor, symbol).text;
}

export function AnalysisMatrix({ state, data, matrix, onCellPress }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const periods = data.window.periods;
  const cs = data.currencySymbol;

  const toggle = (catId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  return (
    <ScrollView horizontal style={styles.hScroll}>
      <View style={styles.wrap}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={[styles.cell, styles.labelCell, styles.headerCell]}>
            <Text style={styles.headerText}>
              {state.flow === 'expense' ? 'Category' : 'Income cat'}
            </Text>
          </View>
          {periods.map((p, i) => (
            <View key={i} style={[styles.cell, styles.headerCell]}>
              <Text style={styles.headerText}>{p.label}</Text>
              <Text style={styles.headerSub}>{p.range}</Text>
            </View>
          ))}
          <View style={[styles.cell, styles.totCell, styles.headerCell]}>
            <Text style={styles.headerText}>Total</Text>
          </View>
        </View>

        {/* Rows */}
        {matrix.map((cat) => {
          const open = expanded.has(cat.categoryId);
          const hasSubs = cat.subRows.length > 0;
          return (
            <View key={cat.categoryId}>
              <View style={styles.dataRow}>
                <View style={[styles.cell, styles.labelCell]}>
                  {hasSubs ? (
                    <AppPressable style={styles.expandBtn} onPress={() => toggle(cat.categoryId)}>
                      <Text style={styles.expandIcon}>{open ? '▼' : '▶'}</Text>
                    </AppPressable>
                  ) : (
                    <View style={styles.expandSpacer} />
                  )}
                  <Text style={styles.catName} numberOfLines={2}>
                    {cat.categoryIcon ? `${cat.categoryIcon} ` : ''}{cat.categoryName}
                  </Text>
                </View>
                {cat.amounts.map((amt, pi) => (
                  <View key={pi} style={styles.cell}>
                    {amt > 0 ? (
                      <AppPressable
                        style={styles.cellBtn}
                        onPress={() =>
                          onCellPress(cat.categoryName, null, periods[pi].label)
                        }
                      >
                        <Text style={[styles.cellValue, { color: state.flow === 'expense' ? colors.moneyNegative : colors.moneyPositive }]}>
                          {moneyAbs(amt, cs)}
                        </Text>
                      </AppPressable>
                    ) : (
                      <Text style={styles.cellZero}>—</Text>
                    )}
                  </View>
                ))}
                <View style={[styles.cell, styles.totCell]}>
                  <Text style={[styles.cellValue, styles.totValue, { color: state.flow === 'expense' ? colors.moneyNegative : colors.moneyPositive }]}>
                    {moneyAbs(cat.rowTotal, cs)}
                  </Text>
                </View>
              </View>
              {open &&
                cat.subRows.map((sub) => (
                  <View key={sub.subcategoryId} style={styles.subRow}>
                    <View style={[styles.cell, styles.labelCell, styles.subLabel]}>
                      <Text style={styles.subName}>{sub.subcategoryName}</Text>
                    </View>
                    {sub.amounts.map((amt, pi) => (
                      <View key={pi} style={styles.cell}>
                        {amt > 0 ? (
                          <AppPressable
                            style={styles.cellBtn}
                            onPress={() =>
                              onCellPress(cat.categoryName, sub.subcategoryName, periods[pi].label)
                            }
                          >
                            <Text style={[styles.cellValue, { color: state.flow === 'expense' ? colors.moneyNegative : colors.moneyPositive }]}>
                              {moneyAbs(amt, cs)}
                            </Text>
                          </AppPressable>
                        ) : (
                          <Text style={styles.cellZero}>—</Text>
                        )}
                      </View>
                    ))}
                    <View style={[styles.cell, styles.totCell]}>
                      <Text style={[styles.cellValue, styles.totValue, { color: state.flow === 'expense' ? colors.moneyNegative : colors.moneyPositive }]}>
                        {moneyAbs(sub.rowTotal, cs)}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const CELL_W = 76;
const LABEL_W = 128;
const TOT_W = 78;

const styles = StyleSheet.create({
  hScroll: {
    flex: 1,
  },
  wrap: {
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.strokeStrong,
  },
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  subRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  cell: {
    width: CELL_W,
    minWidth: CELL_W,
    paddingVertical: space[12],
    paddingHorizontal: space[8],
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  labelCell: {
    width: LABEL_W,
    minWidth: LABEL_W,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: colors.surface,
  },
  subLabel: {
    paddingLeft: space[28],
  },
  headerCell: {
    backgroundColor: colors.backgroundElevated,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  totCell: {
    width: TOT_W,
    minWidth: TOT_W,
    backgroundColor: colors.surfaceHighlight,
  },
  headerText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  headerSub: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: space[3],
  },
  catName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    flex: 1,
  },
  subName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.md,
    color: colors.textSoft,
  },
  expandBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space[6],
  },
  expandIcon: {
    fontSize: 11,
    color: colors.textSoft,
  },
  expandSpacer: {
    width: 28,
    height: 28,
    marginRight: space[6],
  },
  cellBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-end',
    width: '100%',
    paddingVertical: space[4],
  },
  cellValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
  },
  cellZero: {
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    color: colors.textMuted,
  },
  totValue: {
    fontFamily: fonts.bold,
  },
});
