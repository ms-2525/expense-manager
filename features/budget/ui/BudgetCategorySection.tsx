/**
 * Category-first board (prototype C). Same well chrome as `BudgetGrainSection`.
 * Grain chips are `FilterChipStrip` (Year→Day, Cards hub fill/outline,
 * green/amber/red from that bucket’s parent bar, sideways scroll).
 * ⋮ acts on the selected parent.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import {
  formatBudgetGrainLabel,
  isBudgetGrain,
  type BudgetGrain,
} from '../domain';
import type {
  BudgetCategoryBoard,
  BudgetCategoryGrainSlot,
} from './budgetCategoryBoards';
import { budgetSelectedGrainSlot } from './budgetCategoryBoards';
import { budgetGrainChipTone } from './budgetGrainChipTone';
import { budgetGroupPanelStyles } from './budgetGrainPaint';
import { BudgetPeriodStepper } from './BudgetPeriodStepper';
import type { BudgetPaintCard } from './budgetPaint';

export function BudgetCategorySection({
  board,
  selectedGrain,
  onSelectGrain,
  onStepOlder,
  onStepNewer,
  children,
  onPressMenu,
}: {
  board: BudgetCategoryBoard;
  selectedGrain: BudgetGrain | undefined;
  onSelectGrain: (grain: BudgetGrain) => void;
  onStepOlder: (grain: BudgetGrain) => void;
  onStepNewer: (grain: BudgetGrain) => void;
  children: (slot: BudgetCategoryGrainSlot) => ReactNode;
  onPressMenu?: (parent: BudgetPaintCard) => void;
}) {
  const slot = budgetSelectedGrainSlot(board, selectedGrain);
  const emoji = resolveMasterEmoji(board.icon);
  const grainTitle = formatBudgetGrainLabel(slot.grain);
  const chips = board.grains.map((row) => ({
    key: row.grain,
    label: formatBudgetGrainLabel(row.grain),
    tone: budgetGrainChipTone(row.group.parent.tone),
  }));

  return (
    <View
      style={[budgetGroupPanelStyles.panel, budgetGroupPanelStyles.panelOpen]}
    >
      <View style={[budgetGroupPanelStyles.head, budgetGroupPanelStyles.headOpen]}>
        <View style={styles.headRow}>
          {emoji ? <LeadingEmoji emoji={emoji} /> : null}
          <TitleAboveSubtext style={styles.name} numberOfLines={1}>
            {board.name}
          </TitleAboveSubtext>
          {onPressMenu ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`More actions for ${board.name}`}
              hitSlop={8}
              onPress={() => onPressMenu(slot.group.parent)}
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
        <FilterChipStrip
          chips={chips}
          selectedKey={slot.grain}
          onSelect={(key) => {
            if (isBudgetGrain(key)) onSelectGrain(key);
          }}
          style={styles.chips}
        />
        <BudgetPeriodStepper
          grainTitle={grainTitle}
          label={slot.label}
          range={slot.range}
          canStepOlder={slot.canStepOlder}
          canStepNewer={slot.canStepNewer}
          onStepOlder={() => onStepOlder(slot.grain)}
          onStepNewer={() => onStepNewer(slot.grain)}
        />
      </View>
      <View style={budgetGroupPanelStyles.body}>{children(slot)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    paddingTop: space[10],
    paddingBottom: space[8],
  },
  name: {
    ...textStyles.titleAboveSubtext,
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    flex: 1,
    minWidth: 0,
  },
  menuHit: {
    width: space[24],
    height: space[24],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chips: {
    marginHorizontal: space[12],
    marginBottom: space[8],
  },
});
