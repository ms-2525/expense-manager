import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function moneyShort(minor: number, symbol: string): string {
  const a = Math.abs(minor);
  if (a >= 1_00_00_000) return `${symbol}${(a / 1_00_00_000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (a >= 1_00_000) return `${symbol}${(a / 1_00_000).toFixed(1).replace(/\.0$/, '')}L`;
  if (a >= 1000) return `${symbol}${(a / 1000).toFixed(a >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${symbol}${a}`;
}

type Cell = {
  day: number;
  isEmpty: boolean;
  isToday: boolean;
  incomeMinor: number;
  expenseMinor: number;
  transferMinor: number;
};

type Props = {
  calYear: number;
  calMonth: number;
  calCells: Cell[];
  currencySymbol: string;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (day: number) => void;
};

export function AnalysisCalendar({ calYear, calMonth, calCells, currencySymbol: cs, onPrev, onNext, onDayPress }: Props) {
  return (
    <View style={styles.container}>
      {/* Month nav */}
      <View style={styles.nav}>
        <AppPressable style={styles.navBtn} onPress={onPrev} hitSlop={4}>
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </AppPressable>
        <View style={styles.navCenter}>
          <Text style={styles.navTitle}>{MONTH_NAMES[calMonth]} {calYear}</Text>
          <Text style={styles.navSub}>Monthly cash flow · E / I / T per day</Text>
        </View>
        <AppPressable style={styles.navBtn} onPress={onNext} hitSlop={4}>
          <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
        </AppPressable>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekLabel}>{w}</Text>
        ))}
      </View>

      {/* Day grid */}
      <View style={styles.grid}>
        {calCells.map((cell, i) => {
          if (cell.isEmpty) {
            return <View key={`e-${i}`} style={[styles.dayCell, styles.dayEmpty]} />;
          }
          const lines: { text: string; color: string }[] = [];
          if (cell.expenseMinor) lines.push({ text: `E ${moneyShort(cell.expenseMinor, cs)}`, color: colors.moneyNegative });
          if (cell.incomeMinor) lines.push({ text: `I ${moneyShort(cell.incomeMinor, cs)}`, color: colors.moneyPositive });
          if (cell.transferMinor) lines.push({ text: `T ${moneyShort(cell.transferMinor, cs)}`, color: '#7eb6ff' });
          if (!lines.length) lines.push({ text: '—', color: colors.textMuted });

          return (
            <AppPressable
              key={`d-${cell.day}`}
              style={[styles.dayCell, cell.isToday && styles.dayToday]}
              onPress={() => onDayPress(cell.day)}
            >
              <Text style={styles.dayNum}>{cell.day}</Text>
              {lines.map((ln, li) => (
                <Text key={li} style={[styles.dayLine, { color: ln.color }]} numberOfLines={1}>{ln.text}</Text>
              ))}
            </AppPressable>
          );
        })}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={[styles.legendItem, { color: colors.moneyNegative }]}>E Expense</Text>
        <Text style={[styles.legendItem, { color: colors.moneyPositive }]}>I Income</Text>
        <Text style={[styles.legendItem, { color: '#7eb6ff' }]}>T Transfer</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], paddingTop: space[4] },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[10], gap: space[8] },
  navBtn: {
    width: 36, height: 36, borderRadius: 10,
    borderWidth: 1, borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  navCenter: { alignItems: 'center' },
  navTitle: { ...textStyles.titleAboveSubtext, fontSize: fontSize.lg },
  navSub: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  weekRow: { flexDirection: 'row', gap: space[3], marginBottom: space[4] },
  weekLabel: {
    flex: 1, textAlign: 'center',
    fontFamily: fonts.bold, fontSize: 10, color: colors.textMuted,
    paddingVertical: space[4],
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  dayCell: {
    width: '13.4%', minHeight: 56,
    borderRadius: 8, borderWidth: 1, borderColor: colors.stroke,
    backgroundColor: colors.surface,
    padding: space[3], gap: 1,
  },
  dayEmpty: { backgroundColor: 'transparent', borderColor: 'transparent' },
  dayToday: { borderColor: 'rgba(28, 108, 255, 0.55)' },
  dayNum: { fontFamily: fonts.extrabold, fontSize: 10, color: colors.textSoft, marginBottom: 1 },
  dayLine: { fontFamily: fonts.bold, fontSize: 7, lineHeight: 10 },
  legend: { flexDirection: 'row', gap: space[10], flexWrap: 'wrap', marginTop: space[10] },
  legendItem: { fontFamily: fonts.semibold, fontSize: fontSize.xs },
});
