import { StyleSheet, Text, View } from 'react-native';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { formatMoneyMinor } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';

type Props = {
  state: ReturnType<typeof useAnalysis>['state'];
  data: ReturnType<typeof useAnalysis>['data'];
  compareRows: ReturnType<typeof useAnalysis>['compareRows'];
  setCompare: ReturnType<typeof useAnalysis>['setCompare'];
};

function moneyAbs(minor: number, symbol: string): string {
  return formatMoneyMinor(minor, symbol).text;
}

function moneySigned(minor: number, symbol: string): string {
  const formatted = formatMoneyMinor(minor, symbol);
  if (minor > 0) return `+${formatted.text}`;
  return formatted.text;
}

export function AnalysisCompare({ state, data, compareRows, setCompare }: Props) {
  const periods = data.window.periods;
  const cs = data.currencySymbol;
  const a = state.compareA;
  const b = state.compareB;

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Pick two periods from the current grain's last 4. See amounts side by side, then the difference (P1 − P2).
      </Text>

      <View style={styles.pickerRow}>
        <View style={styles.pickerCol}>
          <Text style={styles.pickerLabel}>Period 1</Text>
          <View style={styles.pickerOptions}>
            {periods.map((p, i) => (
              <AppPressable
                key={i}
                style={[styles.pickerOption, a === i && styles.pickerOptionOn]}
                onPress={() => setCompare(i, b)}
              >
                <Text style={[styles.pickerOptionText, a === i && styles.pickerOptionTextOn]}>
                  {p.label}
                </Text>
              </AppPressable>
            ))}
          </View>
        </View>
        <View style={styles.pickerCol}>
          <Text style={styles.pickerLabel}>Period 2</Text>
          <View style={styles.pickerOptions}>
            {periods.map((p, i) => (
              <AppPressable
                key={i}
                style={[styles.pickerOption, b === i && styles.pickerOptionOn]}
                onPress={() => setCompare(a, i)}
              >
                <Text style={[styles.pickerOptionText, b === i && styles.pickerOptionTextOn]}>
                  {p.label}
                </Text>
              </AppPressable>
            ))}
          </View>
        </View>
      </View>

      {/* Summary table */}
      <View style={styles.tableWrap}>
        <View style={styles.tableHeader}>
          <View style={styles.tableCellFlex}><Text style={styles.thText} /></View>
          <View style={styles.tableCell}><Text style={styles.thText}>P1{'\n'}<Text style={styles.thSub}>{periods[a].label}</Text></Text></View>
          <View style={styles.tableCell}><Text style={styles.thText}>P2{'\n'}<Text style={styles.thSub}>{periods[b].label}</Text></Text></View>
          <View style={styles.tableCell}><Text style={styles.thText}>Net{'\n'}<Text style={styles.thSub}>P1 − P2</Text></Text></View>
        </View>
        {compareRows.map((row, i) => {
          if (row.kind === 'category' && !row.p1Minor && !row.p2Minor) return null;
          const netColor = row.netMinor === 0
            ? colors.textPrimary : row.netMinor > 0
              ? colors.moneyPositive : colors.moneyNegative;
          const summaryKinds = ['income', 'expense', 'transfer', 'net'];
          const isSummary = summaryKinds.includes(row.kind);
          const valueColor = row.kind === 'income' ? colors.moneyPositive
            : row.kind === 'expense' ? colors.moneyNegative
              : row.kind === 'transfer' ? colors.textMuted
                : row.kind === 'net' ? (row.p1Minor >= 0 ? colors.moneyPositive : colors.moneyNegative)
                  : colors.moneyNegative;

          return (
            <View key={`${row.kind}-${row.name}`} style={[styles.tableRow, isSummary && styles.tableRowSummary]}>
              <View style={styles.tableCellFlex}>
                <Text style={[styles.rowName, isSummary && styles.rowNameBold]}>
                  {row.categoryIcon ? `${row.categoryIcon} ` : ''}{row.name}
                </Text>
              </View>
              <View style={styles.tableCell}>
                <Text style={[styles.rowValue, { color: valueColor }]}>
                  {row.kind === 'net' ? moneySigned(row.p1Minor, cs) : moneyAbs(row.p1Minor, cs)}
                </Text>
              </View>
              <View style={styles.tableCell}>
                <Text style={[styles.rowValue, { color: valueColor }]}>
                  {row.kind === 'net' ? moneySigned(row.p2Minor, cs) : moneyAbs(row.p2Minor, cs)}
                </Text>
              </View>
              <View style={styles.tableCell}>
                <Text style={[styles.rowValue, { color: netColor }]}>
                  {moneySigned(row.netMinor, cs)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
    gap: space[12],
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    lineHeight: 18,
  },
  pickerRow: {
    flexDirection: 'row',
    gap: space[8],
  },
  pickerCol: {
    flex: 1,
  },
  pickerLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: space[4],
  },
  pickerOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
  },
  pickerOption: {
    paddingHorizontal: space[8],
    paddingVertical: space[6],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  pickerOptionOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pickerOptionText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  pickerOptionTextOn: {
    color: '#fff',
  },
  tableWrap: {
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  tableRowSummary: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  tableCell: {
    width: 72,
    paddingVertical: space[10],
    paddingHorizontal: space[6],
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  tableCellFlex: {
    flex: 1,
    paddingVertical: space[10],
    paddingHorizontal: space[8],
    justifyContent: 'center',
  },
  thText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'right',
  },
  thSub: {
    fontFamily: fonts.regular,
    fontSize: 9,
  },
  rowName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  rowNameBold: {
    fontFamily: fonts.bold,
  },
  rowValue: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    textAlign: 'right',
  },
});
