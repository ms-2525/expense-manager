import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  matrix: ReturnType<typeof useAnalysis>['matrix'];
  data: ReturnType<typeof useAnalysis>['data'];
  flow: 'expense' | 'income';
  onCellPress: (cat: string, sub: string | null, periodLabel: string) => void;
};

export function AnalysisMatrix({ matrix, data, flow, onCellPress }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const periods = data.window.periods;
  const cs = data.currencySymbol;
  const af = data.amountDisplayFormat as any;

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  if (matrix.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No {flow} transactions in this window.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Period header labels */}
      <View style={styles.headerRow}>
        <View style={styles.labelCell}>
          <Text style={styles.headerLabel} />
        </View>
        {periods.map((p, i) => (
          <View key={i} style={styles.periodHeader}>
            <Text style={styles.periodName}>{p.label}</Text>
            <Text style={styles.periodRange}>{p.range}</Text>
          </View>
        ))}
        <View style={styles.totCell}>
          <Text style={styles.headerLabel}>Total</Text>
        </View>
      </View>

      {/* Matrix rows as cards, not a spreadsheet table */}
      {matrix.map((cat) => {
        const open = expanded.has(cat.categoryId);
        const hasSubs = cat.subRows.length > 0;

        return (
          <View key={cat.categoryId} style={styles.catBlock}>
            <GradientSurface variant="custom" borderRadius={radii.sm} style={styles.catCard}>
              {/* Header: expand + name + total */}
              <View style={styles.rowMain}>
                <View style={styles.labelCell}>
                  {hasSubs ? (
                    <AppPressable style={styles.expandBtn} onPress={() => toggle(cat.categoryId)}>
                      <Text style={styles.expandIcon}>{open ? '▼' : '▶'}</Text>
                    </AppPressable>
                  ) : <View style={styles.expandSpacer} />}
                  <Text style={styles.catName} numberOfLines={2}>
                    {cat.categoryIcon ? `${cat.categoryIcon}  ` : ''}{cat.categoryName}
                  </Text>
                </View>
                {cat.amounts.map((amt, pi) => {
                  const cell = (
                    amt > 0 ? (
                      <AppPressable
                        key={pi}
                        style={styles.amtCell}
                        onPress={() => onCellPress(cat.categoryName, null, periods[pi].label)}
                        hitSlop={4}
                      >
                        <MoneyText minor={amt} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.amtText} />
                      </AppPressable>
                    ) : (
                      <View key={pi} style={styles.amtCell}>
                        <Text style={styles.zeroText}>—</Text>
                      </View>
                    )
                  );
                  return cell;
                })}
                <View style={styles.totCell}>
                  <MoneyText minor={cat.rowTotal} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} />
                </View>
              </View>
            </GradientSurface>

            {/* Sub-rows */}
            {open && cat.subRows.map((sub) => (
              <View key={sub.subcategoryId} style={styles.subRow}>
                <View style={styles.labelCell}>
                  <View style={styles.expandSpacer} />
                  <Text style={styles.subName}>{sub.subcategoryName}</Text>
                </View>
                {sub.amounts.map((amt, pi) => (
                  amt > 0 ? (
                    <AppPressable
                      key={pi}
                      style={styles.amtCell}
                      onPress={() => onCellPress(cat.categoryName, sub.subcategoryName, periods[pi].label)}
                      hitSlop={4}
                    >
                      <MoneyText minor={amt} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.amtText} />
                    </AppPressable>
                  ) : (
                    <View key={pi} style={styles.amtCell}>
                      <Text style={styles.zeroText}>—</Text>
                    </View>
                  )
                ))}
                <View style={styles.totCell}>
                  <MoneyText minor={sub.rowTotal} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} />
                </View>
              </View>
            ))}
          </View>
        );
      })}

      <Text style={styles.hint}>Newest → oldest columns. Tap a cell to see matching transactions.</Text>
    </View>
  );
}

const LABEL_W = '36%' as const;
const AMT_W = '16%' as const;

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], paddingTop: space[4], gap: space[4] },
  empty: { ...textStyles.subtext, textAlign: 'center', paddingVertical: space[24] },

  headerRow: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: space[4] },
  periodHeader: { flex: 1, alignItems: 'flex-end', paddingHorizontal: space[4] },
  periodName: { fontFamily: fonts.bold, fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase' },
  periodRange: { fontFamily: fonts.regular, fontSize: 9, color: colors.textSecondary, marginTop: 2 },
  headerLabel: { fontFamily: fonts.bold, fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase' },

  catBlock: { gap: space[2] },
  catCard: { paddingVertical: space[8], paddingHorizontal: space[8] },
  rowMain: { flexDirection: 'row', alignItems: 'center' },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[6],
    paddingHorizontal: space[6],
    marginLeft: space[12],
    backgroundColor: 'rgba(10, 31, 61, 0.55)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
  },

  labelCell: { width: LABEL_W, flexDirection: 'row', alignItems: 'center', gap: space[4] },
  expandBtn: {
    width: 24, height: 24, borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  expandIcon: { fontSize: 10, color: colors.textSoft },
  expandSpacer: { width: 24, height: 24 },
  catName: { ...textStyles.titleAboveSubtext, flex: 1, fontSize: fontSize.base },
  subName: { fontFamily: fonts.medium, fontSize: fontSize.md, color: colors.textSoft, flex: 1 },

  amtCell: { flex: 1, alignItems: 'flex-end', paddingHorizontal: space[4], paddingVertical: space[4] },
  amtText: { fontFamily: fonts.semibold },
  zeroText: { fontFamily: fonts.regular, fontSize: fontSize.md, color: colors.textMuted },
  totCell: { flex: 1, alignItems: 'flex-end', paddingHorizontal: space[4] },

  hint: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 16,
  },
});
