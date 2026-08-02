import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  compareRows: ReturnType<typeof useAnalysis>['compareRows'];
  data: ReturnType<typeof useAnalysis>['data'];
  compareA: number;
  compareB: number;
  setCompare: (a: number, b: number) => void;
};

export function AnalysisCompare({ compareRows, data, compareA, compareB, setCompare }: Props) {
  const periods = data.window.periods;
  const cs = data.currencySymbol;
  const af = data.amountDisplayFormat as any;

  const summaryRows = compareRows.filter((r) => ['income', 'expense', 'transfer', 'net'].includes(r.kind));
  const catRows = compareRows.filter((r) => r.kind === 'category');

  return (
    <View style={styles.container}>
      <Subtext>Pick two periods from the last 4. Amounts side by side, then the difference (P1 − P2).</Subtext>

      {/* Period pickers */}
      <View style={styles.pickerRow}>
        <View style={styles.pickerCol}>
          <Text style={styles.pickerLabel}>Period 1</Text>
          <View style={styles.pickerOptions}>
            {periods.map((p, i) => (
              <AppPressable
                key={i}
                style={[styles.pickerChip, compareA === i && styles.pickerChipOn]}
                onPress={() => setCompare(i, compareB)}
              >
                <Text style={[styles.pickerChipLabel, compareA === i && styles.pickerChipLabelOn]}>{p.label}</Text>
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
                style={[styles.pickerChip, compareB === i && styles.pickerChipOn]}
                onPress={() => setCompare(compareA, i)}
              >
                <Text style={[styles.pickerChipLabel, compareB === i && styles.pickerChipLabelOn]}>{p.label}</Text>
              </AppPressable>
            ))}
          </View>
        </View>
      </View>

      {/* Summary table */}
      <GradientSurface variant="custom" borderRadius={radii.sm} style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <View style={styles.tableNameCol}><Text style={styles.tableTh} /></View>
          <View style={styles.tableValCol}><Text style={styles.tableTh}>P1{'\n'}<Text style={styles.tableThSub}>{periods[compareA].label}</Text></Text></View>
          <View style={styles.tableValCol}><Text style={styles.tableTh}>P2{'\n'}<Text style={styles.tableThSub}>{periods[compareB].label}</Text></Text></View>
          <View style={styles.tableValCol}><Text style={styles.tableTh}>Net{'\n'}<Text style={styles.tableThSub}>P1−P2</Text></Text></View>
        </View>
        {summaryRows.map((row) => {
          const valColor = row.kind === 'income' ? colors.moneyPositive
            : row.kind === 'expense' ? colors.moneyNegative
              : row.kind === 'transfer' ? colors.textMuted
                : row.p1Minor >= 0 ? colors.moneyPositive : colors.moneyNegative;
          const netColor = row.netMinor > 0 ? colors.moneyPositive : row.netMinor < 0 ? colors.moneyNegative : colors.textPrimary;

          return (
            <View key={`sum-${row.kind}`} style={[styles.tableRow, styles.tableRowSummary]}>
              <View style={styles.tableNameCol}>
                <Text style={[styles.tableName, styles.tableNameBold]}>{row.name}</Text>
              </View>
              <MoneyText minor={row.p1Minor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={[styles.tableVal, { color: valColor }]} />
              <MoneyText minor={row.p2Minor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={[styles.tableVal, { color: valColor }]} />
              <Text style={[styles.tableNet, { color: netColor }]}>
                {row.netMinor > 0 ? '+' : row.netMinor < 0 ? '−' : ''}{cs}{Math.abs(row.netMinor).toLocaleString('en-IN')}
              </Text>
            </View>
          );
        })}
      </GradientSurface>

      {/* Category rows */}
      {catRows.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Category spend · side by side</Text>
          <GradientSurface variant="custom" borderRadius={radii.sm} style={styles.tableCard}>
            {catRows.map((row) => {
              const netColor = row.netMinor > 0 ? colors.moneyNegative : row.netMinor < 0 ? colors.moneyPositive : colors.textPrimary;
              return (
                <View key={`cat-${row.name}`} style={styles.tableRow}>
                  <View style={styles.tableNameCol}>
                    <Text style={styles.tableName}>{row.categoryIcon ? `${row.categoryIcon}  ` : ''}{row.name}</Text>
                  </View>
                  <MoneyText minor={row.p1Minor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.tableVal} />
                  <MoneyText minor={row.p2Minor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.tableVal} />
                  <Text style={[styles.tableNet, { color: netColor }]}>
                    {row.netMinor > 0 ? '+' : row.netMinor < 0 ? '−' : ''}{cs}{Math.abs(row.netMinor).toLocaleString('en-IN')}
                  </Text>
                </View>
              );
            })}
          </GradientSurface>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], paddingTop: space[4], gap: space[12] },
  pickerRow: { flexDirection: 'row', gap: space[8] },
  pickerCol: { flex: 1 },
  pickerLabel: { fontFamily: fonts.bold, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: space[4], textTransform: 'uppercase' },
  pickerOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[4] },
  pickerChip: {
    paddingHorizontal: space[10], paddingVertical: space[6],
    borderRadius: radii.pill, borderWidth: 1, borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  pickerChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerChipLabel: { fontFamily: fonts.semibold, fontSize: fontSize.sm, color: colors.textMuted },
  pickerChipLabelOn: { color: '#fff' },

  sectionTitle: { ...textStyles.titleAboveSubtext, marginTop: space[4] },

  tableCard: { overflow: 'hidden' },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundElevated,
    paddingVertical: space[8],
    paddingHorizontal: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: space[8],
    paddingHorizontal: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    alignItems: 'center',
  },
  tableRowSummary: { backgroundColor: 'rgba(255,255,255,0.03)' },
  tableNameCol: { flex: 1, minWidth: 0 },
  tableValCol: { width: 72, alignItems: 'flex-end' },
  tableTh: { fontFamily: fonts.semibold, fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'right' },
  tableThSub: { fontFamily: fonts.regular, fontSize: 9 },
  tableName: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textPrimary },
  tableNameBold: { fontFamily: fonts.bold, fontSize: fontSize.base },
  tableVal: { width: 72, textAlign: 'right' },
  tableNet: { fontFamily: fonts.bold, fontSize: fontSize.sm, width: 72, textAlign: 'right' },
});