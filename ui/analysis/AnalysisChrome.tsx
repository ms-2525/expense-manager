import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GRAINS, useAnalysis, type AnalysisReportId } from './useAnalysis';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { AppPressable } from '@/ui/components/AppPressable';

const GRAIN_LABELS: Record<(typeof GRAINS)[number], string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
};

type AnalysisChromeProps = {
  state: ReturnType<typeof useAnalysis>['state'];
  accountNames: string[];
  setGrain: (g: ReturnType<typeof useAnalysis>['state']['grain']) => void;
  setAccount: (name: string) => void;
  setFlow: (f: 'expense' | 'income') => void;
  showFlow: boolean;
  windowHint: string;
};

export function AnalysisChrome({
  state,
  accountNames,
  setGrain,
  setAccount,
  setFlow,
  showFlow,
  windowHint,
}: AnalysisChromeProps) {
  return (
    <View style={styles.chrome}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.segRow}
      >
        {GRAINS.map((g) => (
          <AppPressable
            key={g}
            style={[styles.segBtn, state.grain === g && styles.segBtnOn]}
            onPress={() => setGrain(g)}
          >
            <Text style={[styles.segLabel, state.grain === g && styles.segLabelOn]}>
              {GRAIN_LABELS[g]}
            </Text>
          </AppPressable>
        ))}
      </ScrollView>
      <Text style={styles.hint} numberOfLines={1}>{windowHint}</Text>
      <View style={styles.chromeRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.accountRow}
        >
          {accountNames.map((name) => (
            <AppPressable
              key={name}
              style={[styles.acctChip, state.accountName === name && styles.acctChipOn]}
              onPress={() => setAccount(name)}
            >
              <Text style={[styles.acctChipLabel, state.accountName === name && styles.acctChipLabelOn]}>
                {name}
              </Text>
            </AppPressable>
          ))}
        </ScrollView>
      </View>
      {showFlow && (
        <View style={styles.flowRow}>
          <AppPressable
            style={[styles.flowBtn, state.flow === 'expense' && styles.flowBtnExpense]}
            onPress={() => setFlow('expense')}
          >
            <Text style={[styles.flowLabel, state.flow === 'expense' && styles.flowLabelExpense]}>
              Expense
            </Text>
          </AppPressable>
          <AppPressable
            style={[styles.flowBtn, state.flow === 'income' && styles.flowBtnIncome]}
            onPress={() => setFlow('income')}
          >
            <Text style={[styles.flowLabel, state.flow === 'income' && styles.flowLabelIncome]}>
              Income
            </Text>
          </AppPressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chrome: {
    paddingHorizontal: space[12],
    paddingTop: space[8],
    paddingBottom: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    backgroundColor: 'rgba(4, 16, 40, 0.92)',
    gap: space[8],
  },
  segRow: {
    gap: space[4],
    paddingBottom: space[2],
  },
  segBtn: {
    paddingHorizontal: space[10],
    paddingVertical: space[6],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  segBtnOn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  segLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  segLabelOn: {
    color: colors.primaryBright,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 14,
    paddingHorizontal: space[2],
  },
  chromeRow: {
    paddingTop: space[2],
  },
  accountRow: {
    gap: space[6],
  },
  acctChip: {
    paddingHorizontal: space[10],
    paddingVertical: space[6],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  acctChipOn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  acctChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  acctChipLabelOn: {
    color: colors.primaryBright,
  },
  flowRow: {
    flexDirection: 'row',
    gap: space[4],
  },
  flowBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  flowBtnExpense: {
    backgroundColor: 'rgba(255, 122, 138, 0.16)',
    borderColor: 'rgba(255, 122, 138, 0.4)',
  },
  flowBtnIncome: {
    backgroundColor: 'rgba(61, 222, 122, 0.14)',
    borderColor: 'rgba(61, 222, 122, 0.4)',
  },
  flowLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  flowLabelExpense: {
    color: colors.moneyNegative,
  },
  flowLabelIncome: {
    color: colors.moneyPositive,
  },
});
