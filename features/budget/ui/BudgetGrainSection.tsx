/**
 * One time-box. Home `AccountTypeGroupSection` stroke + radii, but the
 * open well is recessed (`budgetGrainPaint`) so `groupCardBox` cards lift.
 * Do not fill the well with `surfaceAlt`.
 */
import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { formatBudgetGrainLabel, type BudgetGrain } from '../domain';
import {
  budgetGrainCollapsedPeriodLabel,
  budgetGrainShowsStepper,
} from './budgetGrainCollapse';
import { budgetGroupPanelStyles } from './budgetGrainPaint';
import { BudgetPeriodStepper } from './BudgetPeriodStepper';
import { budgetGrainCountPaint, type BudgetCountBucket } from './budgetTone';

export function BudgetGrainSection({
  grain,
  label,
  range,
  ok,
  warning,
  red,
  exceeded,
  collapsed,
  canStepOlder,
  canStepNewer,
  empty,
  onToggle,
  onStepOlder,
  onStepNewer,
  children,
}: {
  grain: BudgetGrain;
  label: string;
  range: string;
  ok: number;
  warning: number;
  red: number;
  exceeded: number;
  collapsed: boolean;
  canStepOlder: boolean;
  canStepNewer: boolean;
  empty: boolean;
  onToggle: () => void;
  onStepOlder: () => void;
  onStepNewer: () => void;
  children: ReactNode;
}) {
  const title = formatBudgetGrainLabel(grain);
  const showCounts = ok + warning + red + exceeded > 0;
  const showStepper = budgetGrainShowsStepper(collapsed);
  const collapsedPeriod = budgetGrainCollapsedPeriodLabel(collapsed, label);
  return (
    <View
      style={[
        budgetGroupPanelStyles.panel,
        !collapsed && budgetGroupPanelStyles.panelOpen,
      ]}
    >
      <View
        style={[
          budgetGroupPanelStyles.head,
          collapsed ? styles.headCollapsed : budgetGroupPanelStyles.headOpen,
        ]}
      >
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`${title} section`}
          accessibilityState={{ expanded: !collapsed }}
          onPress={onToggle}
          style={[
            styles.headHit,
            collapsed ? styles.headHitCollapsed : styles.headHitOpen,
          ]}
        >
          <Ionicons
            name={collapsed ? 'chevron-forward' : 'chevron-down'}
            size={iconSize.chevron}
            color={colors.textMuted}
          />
          <Text style={styles.name}>{title}</Text>
          {showCounts ? (
            <View style={styles.pills}>
              <ToneCount value={ok} tone="ok" />
              <ToneCount value={warning} tone="warning" />
              <ToneCount value={red} tone="red" />
              <ToneCount value={exceeded} tone="exceeded" />
            </View>
          ) : null}
          {collapsedPeriod ? (
            <Subtext style={styles.collapsedPeriod} numberOfLines={1}>
              {collapsedPeriod}
            </Subtext>
          ) : null}
        </AppPressable>
        {showStepper ? (
          <BudgetPeriodStepper
            grainTitle={title}
            label={label}
            range={range}
            canStepOlder={canStepOlder}
            canStepNewer={canStepNewer}
            onStepOlder={onStepOlder}
            onStepNewer={onStepNewer}
          />
        ) : null}
      </View>
      {collapsed ? null : (
        <View style={budgetGroupPanelStyles.body}>
          {empty ? (
            <Subtext style={styles.empty}>
              No {title.toLowerCase()} budgets on this tab.
            </Subtext>
          ) : (
            children
          )}
        </View>
      )}
    </View>
  );
}

function ToneCount({
  value,
  tone,
}: {
  value: number;
  tone: BudgetCountBucket;
}) {
  const paint = budgetGrainCountPaint(tone);
  const a11y =
    tone === 'ok'
      ? 'ok'
      : tone === 'warning'
        ? 'warning'
        : tone === 'exceeded'
          ? 'over budget'
          : 'red';
  return (
    <View
      style={[
        styles.tonePill,
        {
          borderColor: paint.borderColor,
          backgroundColor: paint.backgroundColor,
        },
      ]}
      accessibilityLabel={`${a11y} ${value}`}
    >
      <Text style={[styles.toneNum, { color: paint.color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  /**
   * Padding lives on the header pressable so a collapsed tap hits the
   * whole band (width 100% on the hit). Panel chrome is `budgetGroupPanelStyles`.
   */
  headCollapsed: {
    borderBottomWidth: 0,
  },
  headHit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    width: '100%',
    alignSelf: 'stretch',
    paddingHorizontal: space[12],
  },
  headHitCollapsed: {
    paddingVertical: space[10],
  },
  headHitOpen: {
    paddingTop: space[10],
    paddingBottom: space[8],
  },
  name: {
    ...textStyles.titleAboveSubtext,
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    flexShrink: 0,
  },
  pills: { flexDirection: 'row', gap: space[4], flexShrink: 0 },
  collapsedPeriod: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontSize: fontSize.sm,
  },
  tonePill: {
    minWidth: space[22],
    height: space[22],
    paddingHorizontal: space[6],
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toneNum: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
  },
  empty: {
    paddingVertical: space[8],
    paddingHorizontal: space[4],
  },
});
