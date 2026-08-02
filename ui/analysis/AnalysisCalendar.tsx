import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { formatMoneyMinor } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = [
  '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function moneyShort(minor: number, symbol: string): string {
  const a = Math.abs(minor);
  if (a >= 100000) return `${symbol}${(a / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (a >= 1000) return `${symbol}${(a / 1000).toFixed(a >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${symbol}${a}`;
}

type Props = {
  calYear: number;
  calMonth: number;
  calCells: { day: number; isEmpty: boolean; isToday: boolean; incomeMinor: number; expenseMinor: number; transferMinor: number }[];
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (day: number) => void;
  currencySymbol: string;
};

export function AnalysisCalendar({
  calYear, calMonth, calCells,
  canPrev, canNext, onPrev, onNext, onDayPress,
  currencySymbol: cs,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.nav}>
        <AppPressable
          style={[styles.navBtn, !canPrev && styles.navBtnDisabled]}
          onPress={onPrev}
          disabled={!canPrev}
        >
          <Text style={styles.navArrow}>‹</Text>
        </AppPressable>
        <View style={styles.navCenter}>
          <Text style={styles.navTitle}>{MONTH_NAMES[calMonth]} {calYear}</Text>
          <Text style={styles.navSub}>Monthly cash flow · E / I / T per day</Text>
        </View>
        <AppPressable
          style={[styles.navBtn, !canNext && styles.navBtnDisabled]}
          onPress={onNext}
          disabled={!canNext}
        >
          <Text style={styles.navArrow}>›</Text>
        </AppPressable>
      </View>

      <View style={styles.weekdaysRow}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekday}>{w}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {calCells.map((cell, i) => {
          if (cell.isEmpty) {
            return <View key={`e-${i}`} style={[styles.dayCell, styles.emptyCell]} />;
          }
          const lines: string[] = [];
          if (cell.expenseMinor) lines.push(`E ${moneyShort(cell.expenseMinor, cs)}`);
          if (cell.incomeMinor) lines.push(`I ${moneyShort(cell.incomeMinor, cs)}`);
          if (cell.transferMinor) lines.push(`T ${moneyShort(cell.transferMinor, cs)}`);
          if (!lines.length) lines.push('—');

          return (
            <AppPressable
              key={`d-${cell.day}`}
              style={[styles.dayCell, cell.isToday && styles.todayCell]}
              onPress={() => onDayPress(cell.day)}
            >
              <Text style={styles.dayNum}>{cell.day}</Text>
              {lines.map((ln, li) => {
                const eWord = ln.startsWith('E ');
                const iWord = ln.startsWith('I ');
                const tWord = ln.startsWith('T ');
                const color = eWord
                  ? colors.moneyNegative : iWord
                    ? colors.moneyPositive : tWord
                      ? '#7eb6ff' : colors.textMuted;
                return (
                  <Text key={li} style={[styles.dayLine, { color }]} numberOfLines={1}>
                    {ln}
                  </Text>
                );
              })}
            </AppPressable>
          );
        })}
      </View>

      <View style={styles.legend}>
        <Text style={[styles.legendItem, { color: colors.moneyNegative }]}>E Expense</Text>
        <Text style={[styles.legendItem, { color: colors.moneyPositive }]}>I Income</Text>
        <Text style={[styles.legendItem, { color: '#7eb6ff' }]}>T Transfer</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space[10],
    gap: space[8],
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.35,
  },
  navArrow: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  navCenter: {
    alignItems: 'center',
  },
  navTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  navSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  weekdaysRow: {
    flexDirection: 'row',
    gap: space[3],
    marginBottom: space[4],
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 9,
    color: colors.textMuted,
    paddingVertical: space[4],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[3],
  },
  dayCell: {
    width: '13.4%',
    minHeight: 62,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: colors.surface,
    padding: space[3],
    gap: 1,
  },
  emptyCell: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  todayCell: {
    borderColor: 'rgba(28, 108, 255, 0.55)',
  },
  dayNum: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xs,
    color: colors.textSoft,
    marginBottom: 2,
  },
  dayLine: {
    fontFamily: fonts.bold,
    fontSize: 7,
    lineHeight: 10,
  },
  legend: {
    flexDirection: 'row',
    gap: space[10],
    flexWrap: 'wrap',
    marginTop: space[10],
  },
  legendItem: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
  },
});
