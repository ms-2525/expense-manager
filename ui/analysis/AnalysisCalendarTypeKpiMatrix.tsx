/**
 * Type-view month fold — one matrix: Inflow / Outflow / Net × Income / Expense / Investment.
 * Each type column is still one press target (header + body cells) → that
 * type’s full month list. Rows (not columns) are the layout axis so every
 * cell in a logical row shares height.
 */

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { analysisMatrixRowAlign } from './analysisMatrixChrome';
import { analysisPanelStyles } from './analysisPanelStyles';
import type { CalendarTypeKpiMatrix } from './calendarChrome';

type Props = {
  matrix: CalendarTypeKpiMatrix;
  onColumnPress?: (key: CalendarTypeKpiMatrix['columns'][number]['key']) => void;
};

type TypeCol = CalendarTypeKpiMatrix['columns'][number];

function TypeColumn({
  col,
  onColumnPress,
  children,
}: {
  col: TypeCol;
  onColumnPress?: Props['onColumnPress'];
  children: ReactNode;
}) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`Show all ${col.label} transactions for this month`}
      disabled={!onColumnPress}
      style={[styles.typeCol, { backgroundColor: col.soft }]}
      onPress={() => onColumnPress?.(col.key)}
    >
      {children}
    </AppPressable>
  );
}

export function AnalysisCalendarTypeKpiMatrix({
  matrix,
  onColumnPress,
}: Props) {
  return (
    <View style={[analysisPanelStyles.panel, styles.table]}>
      <View style={styles.grid}>
        <View style={styles.headerRow}>
          <View style={[styles.labelCol, styles.headCell]} />
          {matrix.columns.map((col) => (
            <TypeColumn
              key={col.key}
              col={col}
              onColumnPress={onColumnPress}
            >
              <View style={[styles.headCell, styles.fill]}>
                <View style={[styles.dot, { backgroundColor: col.solid }]} />
                <Text
                  style={[styles.colHeadText, { color: col.solid }]}
                  numberOfLines={1}
                >
                  {col.label}
                </Text>
              </View>
            </TypeColumn>
          ))}
        </View>
        {matrix.rows.map((row) => (
          <View key={row.key} style={styles.bodyRow}>
            <View style={[styles.labelCol, styles.bodyCell]}>
              <Text style={styles.rowLabel} numberOfLines={1}>
                {row.label}
              </Text>
            </View>
            {matrix.columns.map((col, colIndex) => {
              const cell = row.cells[colIndex];
              if (!cell) return null;
              return (
                <TypeColumn
                  key={col.key}
                  col={col}
                  onColumnPress={onColumnPress}
                >
                  <View style={[styles.bodyCell, styles.fill]}>
                    <Text style={styles.cellLine} numberOfLines={1}>
                      <Text style={[styles.amount, { color: cell.color }]}>
                        {cell.amountText}
                      </Text>
                      <Text style={styles.count}> ({cell.count})</Text>
                    </Text>
                  </View>
                </TypeColumn>
              );
            })}
          </View>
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
    width: '100%',
  },
  headerRow: {
    ...analysisMatrixRowAlign,
  },
  bodyRow: {
    ...analysisMatrixRowAlign,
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
  fill: {
    flex: 1,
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
