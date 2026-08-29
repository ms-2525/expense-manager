import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { groupCardBoxStyles } from '@/ui/components/groupCardBox';
import { colors, iconSize, radii, space } from '@/ui/theme/tokens';

import { budgetCardOnGrainWell } from './budgetGrainPaint';
import {
  budgetInnerSurfaceVariant,
  type BudgetPaintCard,
  type BudgetPaintGroup,
} from './budgetPaint';
import { budgetCardPressAccessibilityLabel } from './budgetCardLines';
import {
  BudgetFillMetrics,
  BudgetFillRow,
  BudgetFillTitle,
  parentBudgetDateRange,
} from './BudgetFillRow';
import type { BudgetCategoryGrainChips } from './BudgetCategorySection';

export function BudgetCard({
  group,
  currencySymbol,
  amountFormat,
  dateFormat,
  onPressParent,
  onPressChild,
  onPressMenu,
  onPressPercent,
  highlighted = false,
  titleName,
  showLeadingEmoji = true,
  showLinkedMark = false,
  grainChips = null,
}: {
  group: BudgetPaintGroup;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  onPressParent: (card: BudgetPaintCard) => void;
  onPressChild?: (card: BudgetPaintCard) => void;
  onPressMenu?: (parent: BudgetPaintCard) => void;
  onPressPercent?: (card: BudgetPaintCard) => void;
  highlighted?: boolean;
  titleName?: string;
  showLeadingEmoji?: boolean;
  showLinkedMark?: boolean;
  grainChips?: BudgetCategoryGrainChips | null;
}) {
  const inactive = !group.parent.active;
  const body = (
    <>
      <View style={styles.header}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={budgetCardPressAccessibilityLabel(
            group.parent,
            group.parent.name,
          )}
          onPress={() => onPressParent(group.parent)}
          style={styles.headerBody}
        >
          <BudgetFillTitle
            card={group.parent}
            name={titleName}
            showLeadingEmoji={showLeadingEmoji}
            showInactiveChip={inactive}
            dateRange={parentBudgetDateRange(group.parent, dateFormat)}
            onPressPercent={onPressPercent}
            showLinkedMark={showLinkedMark}
            grainChips={grainChips}
          />
        </AppPressable>
        {onPressMenu ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${group.parent.name}`}
            hitSlop={8}
            onPress={() => onPressMenu(group.parent)}
            style={styles.menuHit}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={iconSize.header}
              color={colors.textMuted}
            />
          </AppPressable>
        ) : null}
      </View>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={budgetCardPressAccessibilityLabel(
          group.parent,
          group.parent.name,
        )}
        onPress={() => onPressParent(group.parent)}
      >
        <BudgetFillMetrics
          card={group.parent}
          currencySymbol={currencySymbol}
          amountFormat={amountFormat}
        />
      </AppPressable>
      {group.children.map((child) => {
        const fill = (
          <BudgetFillRow
            card={child}
            parentCard={group.parent}
            currencySymbol={currencySymbol}
            amountFormat={amountFormat}
            dateFormat={dateFormat}
            showInactiveChip={!child.active}
            nested
            onPressPercent={onPressPercent}
          />
        );
        const shell = child.active ? (
          <GradientSurface
            variant={budgetInnerSurfaceVariant(child)}
            borderRadius={radii.md}
            style={groupCardBoxStyles.inner}
          >
            {fill}
          </GradientSurface>
        ) : (
          <View style={[groupCardBoxStyles.inner, styles.innerInactive]}>
            {fill}
          </View>
        );
        return (
          <AppPressable
            key={child.id}
            accessibilityRole="button"
            accessibilityLabel={budgetCardPressAccessibilityLabel(
              child,
              child.name,
            )}
            onPress={() => onPressChild?.(child)}
          >
            {shell}
          </AppPressable>
        );
      })}
    </>
  );

  return (
    <View
      style={[
        groupCardBoxStyles.box,
        !inactive && budgetCardOnGrainWell,
        inactive && styles.boxInactive,
        highlighted && groupCardBoxStyles.highlighted,
      ]}
    >
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  boxInactive: {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
    paddingBottom: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  headerBody: { flex: 1, minWidth: 0 },
  /** Vertical ⋮ — not HeaderIconButton (40px header ring) or GroupAddRing. */
  menuHit: {
    width: space[24],
    height: space[24],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  innerInactive: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    borderRadius: radii.md,
    backgroundColor: 'transparent',
  },
});
