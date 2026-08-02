import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { GRAINS } from './useAnalysis';
import type { AnalysisGrain } from '@/domain/analysis';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

const GRAIN_LABELS: Record<string, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
};

type AnalysisChromeProps = {
  grain: AnalysisGrain;
  accountName: string;
  accountNames: string[];
  flow: 'expense' | 'income';
  showFlow: boolean;
  onGrainChange: (g: AnalysisGrain) => void;
  onAccountChange: (name: string) => void;
  onFlowChange: (f: 'expense' | 'income') => void;
};

export function AnalysisChrome({
  grain,
  accountName,
  accountNames,
  flow,
  showFlow,
  onGrainChange,
  onAccountChange,
  onFlowChange,
}: AnalysisChromeProps) {
  const [grainOpen, setGrainOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <>
      <View style={styles.wrap} collapsable={false}>
        <View style={styles.row}>
          <View style={styles.pickerSlot}>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Period grain: ${GRAIN_LABELS[grain]}`}
              onPress={() => setGrainOpen(true)}
              style={styles.pickerPress}
            >
              <Ionicons name="calendar-outline" size={iconSize.calendar} color={colors.primaryBright} style={styles.pickerIcon} />
              <Text style={styles.pickerValue} numberOfLines={1}>{GRAIN_LABELS[grain]}</Text>
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            </AppPressable>
          </View>
          <View style={styles.pickerSlot}>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Account: ${accountName}`}
              onPress={() => setAccountOpen(true)}
              style={styles.pickerPress}
            >
              <Ionicons name="wallet-outline" size={iconSize.calendar} color={colors.primaryBright} style={styles.pickerIcon} />
              <Text style={styles.pickerValue} numberOfLines={1}>{accountName}</Text>
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            </AppPressable>
          </View>
        </View>

        {showFlow ? (
          <View style={styles.flowRow}>
            <AppPressable style={[styles.flowBtn, flow === 'expense' && styles.flowBtnExpense]} onPress={() => onFlowChange('expense')}>
              <Text style={[styles.flowLabel, flow === 'expense' && styles.flowLabelExpense]}>Expense</Text>
            </AppPressable>
            <AppPressable style={[styles.flowBtn, flow === 'income' && styles.flowBtnIncome]} onPress={() => onFlowChange('income')}>
              <Text style={[styles.flowLabel, flow === 'income' && styles.flowLabelIncome]}>Income</Text>
            </AppPressable>
          </View>
        ) : null}
      </View>

      <CenteredOverlay visible={grainOpen} onDismiss={() => setGrainOpen(false)} bodyStyle={selectSheetStyles.sheet}>
        <Text style={selectSheetStyles.sheetTitle}>Period grain</Text>
        <Text style={selectSheetStyles.sheetHint}>Choose the resolution for the last-4-period window.</Text>
        {GRAINS.map((g) => {
          const selected = grain === g;
          return (
            <AppPressable
              key={g}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => { onGrainChange(g); setGrainOpen(false); }}
              style={[selectSheetStyles.sheetRow, selected && selectSheetStyles.sheetRowSelected]}
            >
              <Text style={[selectSheetStyles.sheetRowLabel, selected && selectSheetStyles.sheetRowLabelSelected]}>{GRAIN_LABELS[g]}</Text>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.primaryBright} style={selectSheetStyles.selectedCheck} /> : <View style={selectSheetStyles.selectedCheckSpacer} />}
            </AppPressable>
          );
        })}
      </CenteredOverlay>

      <CenteredOverlay visible={accountOpen} onDismiss={() => setAccountOpen(false)} bodyStyle={selectSheetStyles.sheet}>
        <Text style={selectSheetStyles.sheetTitle}>Account</Text>
        <Text style={selectSheetStyles.sheetHint}>Scope the entire Analysis shell to one account, or view all.</Text>
        {accountNames.map((name) => {
          const selected = accountName === name;
          return (
            <AppPressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => { onAccountChange(name); setAccountOpen(false); }}
              style={[selectSheetStyles.sheetRow, selected && selectSheetStyles.sheetRowSelected]}
            >
              <Text style={[selectSheetStyles.sheetRowLabel, selected && selectSheetStyles.sheetRowLabelSelected]} numberOfLines={1}>{name}</Text>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.primaryBright} style={selectSheetStyles.selectedCheck} /> : <View style={selectSheetStyles.selectedCheckSpacer} />}
            </AppPressable>
          );
        })}
      </CenteredOverlay>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: space[12],
    paddingTop: space[8],
    paddingBottom: space[8],
    gap: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    backgroundColor: 'rgba(4, 16, 40, 0.92)',
  },
  row: { flexDirection: 'row', gap: space[8] },
  pickerSlot: { flex: 1, height: space[44] },
  pickerPress: {
    width: '100%',
    height: space[44],
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[8],
  },
  pickerIcon: { marginRight: space[6], flexShrink: 0 },
  pickerValue: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textPrimary },
  flowRow: { flexDirection: 'row', gap: space[4] },
  flowBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  flowBtnExpense: { backgroundColor: 'rgba(255, 122, 138, 0.14)', borderColor: 'rgba(255, 122, 138, 0.36)' },
  flowBtnIncome: { backgroundColor: 'rgba(61, 222, 122, 0.12)', borderColor: 'rgba(61, 222, 122, 0.34)' },
  flowLabel: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: colors.textMuted },
  flowLabelExpense: { color: colors.moneyNegative },
  flowLabelIncome: { color: colors.moneyPositive },
});
