import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisGrain } from '@/domain/analysis';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import { GRAINS } from './useAnalysis';

const GRAIN_LABELS: Record<AnalysisGrain, string> = {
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
  /** Newest period label (e.g. "Aug 26") — center of the window navigator. */
  newestPeriodLabel: string;
  /** Full window range for a11y / subtitle (oldest → newest). */
  windowRangeLabel: string;
  periodOffset: number;
  canStepBack: boolean;
  canStepForward: boolean;
  onGrainChange: (g: AnalysisGrain) => void;
  onAccountChange: (name: string) => void;
  onFlowChange: (f: 'expense' | 'income') => void;
  /** +1 = further into the past; −1 = toward present. */
  onStepPeriod: (dir: 1 | -1) => void;
  onResetPeriod: () => void;
};

export function AnalysisChrome({
  grain,
  accountName,
  accountNames,
  flow,
  showFlow,
  newestPeriodLabel,
  windowRangeLabel,
  periodOffset,
  canStepBack,
  canStepForward,
  onGrainChange,
  onAccountChange,
  onFlowChange,
  onStepPeriod,
  onResetPeriod,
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
              <Ionicons
                name="calendar-outline"
                size={iconSize.calendar}
                color={colors.primaryBright}
                style={styles.pickerIcon}
              />
              <Text style={styles.pickerValue} numberOfLines={1}>
                {GRAIN_LABELS[grain]}
              </Text>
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
              <Ionicons
                name="wallet-outline"
                size={iconSize.calendar}
                color={colors.primaryBright}
                style={styles.pickerIcon}
              />
              <Text style={styles.pickerValue} numberOfLines={1}>
                {accountName}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            </AppPressable>
          </View>
        </View>

        {/* Slide the last-N window through time (Month grain → previous months, etc.) */}
        <View style={styles.periodNav}>
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Older periods"
            accessibilityState={{ disabled: !canStepBack }}
            disabled={!canStepBack}
            onPress={() => onStepPeriod(1)}
            style={[styles.periodNavBtn, !canStepBack && styles.periodNavBtnDisabled]}
            hitSlop={4}
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={canStepBack ? colors.textPrimary : colors.textMuted}
            />
          </AppPressable>

          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={
              periodOffset === 0
                ? `Analysis window ending now: ${windowRangeLabel}. Tap to stay on current.`
                : `Analysis window: ${windowRangeLabel}. Tap to jump to current period.`
            }
            onPress={periodOffset === 0 ? undefined : onResetPeriod}
            style={styles.periodNavCenter}
            disabled={periodOffset === 0}
          >
            <Text style={styles.periodNavTitle} numberOfLines={1}>
              {newestPeriodLabel}
              {periodOffset === 0 ? '' : ' · ending'}
            </Text>
            <Text style={styles.periodNavSub} numberOfLines={1}>
              {periodOffset === 0
                ? windowRangeLabel || 'Current window'
                : `${windowRangeLabel} · tap for now`}
            </Text>
          </AppPressable>

          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Newer periods"
            accessibilityState={{ disabled: !canStepForward }}
            disabled={!canStepForward}
            onPress={() => onStepPeriod(-1)}
            style={[styles.periodNavBtn, !canStepForward && styles.periodNavBtnDisabled]}
            hitSlop={4}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={canStepForward ? colors.textPrimary : colors.textMuted}
            />
          </AppPressable>
        </View>

        {showFlow ? (
          <View style={styles.flowRow}>
            <AppPressable
              accessibilityRole="button"
              accessibilityState={{ selected: flow === 'expense' }}
              style={[styles.flowBtn, flow === 'expense' && styles.flowBtnExpense]}
              onPress={() => onFlowChange('expense')}
            >
              <Text style={[styles.flowLabel, flow === 'expense' && styles.flowLabelExpense]}>
                Expense
              </Text>
            </AppPressable>
            <AppPressable
              accessibilityRole="button"
              accessibilityState={{ selected: flow === 'income' }}
              style={[styles.flowBtn, flow === 'income' && styles.flowBtnIncome]}
              onPress={() => onFlowChange('income')}
            >
              <Text style={[styles.flowLabel, flow === 'income' && styles.flowLabelIncome]}>
                Income
              </Text>
            </AppPressable>
          </View>
        ) : null}
      </View>

      <CenteredOverlay
        visible={grainOpen}
        onDismiss={() => setGrainOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Period grain</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Resolution for each column (day / week / month…). Use the arrows below the
          pickers to move the window into the past.
        </Text>
        {GRAINS.map((g) => {
          const selected = grain === g;
          return (
            <AppPressable
              key={g}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                onGrainChange(g);
                setGrainOpen(false);
              }}
              style={[selectSheetStyles.sheetRow, selected && selectSheetStyles.sheetRowSelected]}
            >
              <Text
                style={[
                  selectSheetStyles.sheetRowLabel,
                  selected && selectSheetStyles.sheetRowLabelSelected,
                ]}
              >
                {GRAIN_LABELS[g]}
              </Text>
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={20}
                  color={colors.primaryBright}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
      </CenteredOverlay>

      <CenteredOverlay
        visible={accountOpen}
        onDismiss={() => setAccountOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Account</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Scope the entire Analysis shell to one account, or view all.
        </Text>
        {accountNames.map((name) => {
          const selected = accountName === name;
          return (
            <AppPressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                onAccountChange(name);
                setAccountOpen(false);
              }}
              style={[selectSheetStyles.sheetRow, selected && selectSheetStyles.sheetRowSelected]}
            >
              <Text
                style={[
                  selectSheetStyles.sheetRowLabel,
                  selected && selectSheetStyles.sheetRowLabelSelected,
                ]}
                numberOfLines={1}
              >
                {name}
              </Text>
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={20}
                  color={colors.primaryBright}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
      </CenteredOverlay>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: space[4],
    paddingBottom: space[4],
    gap: space[6],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    backgroundColor: colors.backgroundElevated,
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
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[8],
  },
  pickerIcon: { marginRight: space[6], flexShrink: 0 },
  pickerValue: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  periodNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
  },
  periodNavBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodNavBtnDisabled: {
    opacity: 0.4,
  },
  periodNavCenter: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: space[2],
    paddingHorizontal: space[4],
  },
  periodNavTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  periodNavSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 1,
  },
  flowRow: { flexDirection: 'row', gap: space[4] },
  flowBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[8],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  flowBtnExpense: {
    backgroundColor: moneyFlow.expense.soft,
    borderColor: moneyFlow.expense.border,
  },
  flowBtnIncome: {
    backgroundColor: moneyFlow.income.soft,
    borderColor: moneyFlow.income.border,
  },
  flowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textMuted,
  },
  flowLabelExpense: { color: moneyFlow.expense.solid },
  flowLabelIncome: { color: moneyFlow.income.solid },
});
