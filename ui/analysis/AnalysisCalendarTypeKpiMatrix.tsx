/**
 * Type-view month fold — one matrix: Inflow / Outflow / Net × Income / Expense / Investment.
 * The whole type column is one press target → that type’s full month list.
 */

import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { analysisPanelStyles } from './analysisPanelStyles';
import type { CalendarTypeKpiMatrix } from './calendarChrome';

type Props = {
  matrix: CalendarTypeKpiMatrix;
  onColumnPress?: (key: CalendarTypeKpiMatrix['columns'][number]['key']) => void;
};

export function AnalysisCalendarTypeKpiMatrix({
  matrix,
  onColumnPress,
}: Props) {
  return (
    <View style={[analysisPanelStyles.panel, styles.table]}>
      <View style={styles.grid}>
        <View style={styles.labelCol}>
          <View style={styles.headCell} />
          {matrix.rows.map((row) => (
            <View key={row.key} style={styles.bodyCell}>
              <Text style={styles.rowLabel} numberOfLines={1}>
                {row.label}
              </Text>
            </View>
          ))}
        </View>
        {matrix.columns.map((col, colIndex) => (
          <AppPressable
            key={col.key}
            accessibilityRole="button"
            accessibilityLabel={`Show all ${col.label} transactions for this month`}
            disabled={!onColumnPress}
            style={[styles.typeCol, { backgroundColor: col.soft }]}
            onPress={() => onColumnPress?.(col.key)}
          >
            <View style={styles.headCell}>
              <View style={[styles.dot, { backgroundColor: col.solid }]} />
              <Text
                style={[styles.colHeadText, { color: col.solid }]}
                numberOfLines={1}
              >
                {col.label}
              </Text>
            </View>
            {matrix.rows.map((row) => {
              const cell = row.cells[colIndex];
              if (!cell) return null;
              return (
                <View key={row.key} style={styles.bodyCell}>
                  <Text style={styles.cellLine} numberOfLines={1}>
                    <Text style={[styles.amount, { color: cell.color }]}>
                      {cell.amountText}
                    </Text>
                    <Text style={styles.count}> ({cell.count})</Text>
                  </Text>
                </View>
              );
            })}
          </AppPressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  labelCol: {
    width: 56,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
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
    paddingRight: space[2],
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  colHeadText: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  cellLine: {
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  count: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
