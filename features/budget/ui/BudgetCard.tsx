import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

import type { BudgetProjection, BudgetSortedGroup } from '../domain';
import { BudgetFillRow } from './BudgetFillRow';

export function BudgetCard({
  group,
  currencySymbol,
  amountFormat,
  dateFormat,
  onPressParent,
  onPressChild,
  onAddSub,
  linkedCount = 0,
  onOpenLinked,
}: {
  group: BudgetSortedGroup;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  onPressParent: (card: BudgetProjection) => void;
  onPressChild?: (card: BudgetProjection) => void;
  onAddSub?: (parent: BudgetProjection) => void;
  linkedCount?: number;
  onOpenLinked?: (parent: BudgetProjection) => void;
}) {
  const inactive = !group.parent.active;
  return (
    <View style={[styles.box, inactive && styles.boxInactive]}>
      <View style={styles.header}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Edit ${group.parent.name} budget`}
          onPress={() => onPressParent(group.parent)}
          style={styles.headerBody}
        >
          <BudgetFillRow
            card={group.parent}
            currencySymbol={currencySymbol}
            amountFormat={amountFormat}
            dateFormat={dateFormat}
          />
        </AppPressable>
        <View style={styles.trailing}>
          {onAddSub ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Add sub-category budget to ${group.parent.name}`}
              onPress={() => onAddSub(group.parent)}
              style={styles.addRing}
            >
              <Ionicons
                name="add-outline"
                size={iconSize.header}
                color={colors.primaryBright}
              />
            </AppPressable>
          ) : null}
          {linkedCount >= 2 && onOpenLinked ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Linked ${linkedCount} budgets`}
              onPress={() => onOpenLinked(group.parent)}
            >
              <Text style={styles.linked}>Linked {linkedCount}</Text>
            </AppPressable>
          ) : null}
        </View>
      </View>
      {group.children.map((child) => (
        <AppPressable
          key={child.id}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${child.name} budget`}
          onPress={() => onPressChild?.(child)}
          style={[styles.inner, !child.active && styles.boxInactive]}
        >
          <BudgetFillRow
            card={child}
            currencySymbol={currencySymbol}
            amountFormat={amountFormat}
            dateFormat={dateFormat}
          />
        </AppPressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[12],
    gap: space[10],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
  },
  headerBody: { flex: 1, minWidth: 0 },
  trailing: { alignItems: 'center', gap: space[6], width: space[36] },
  addRing: {
    width: space[36],
    height: space[36],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linked: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.primary,
    textAlign: 'center',
  },
  boxInactive: {
    borderStyle: 'dashed',
  },
  inner: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[10],
  },
});
