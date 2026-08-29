/**
 * Parent-card ⋮ menu. Add sub-category always; Linked only when
 * 2+ parent cards share the category (same rule as the old Linked chip).
 * Icons reuse compact + / Linked chip paint (not a second button).
 */

import type { ActionOptionIcon } from '@/ui/components/ActionOptionSheet';
import { colors } from '@/ui/theme/tokens';

export type BudgetParentMenuAction = 'add-sub' | 'linked';

export type BudgetParentMenuItem = {
  action: BudgetParentMenuAction;
  label: string;
  icon: ActionOptionIcon;
};

const ADD_ICON: ActionOptionIcon = {
  name: 'add',
  color: colors.primaryInk,
  backgroundColor: colors.primarySoft,
  borderColor: colors.primaryInk,
};

export const BUDGET_LINKED_MARK_ICON = {
  name: 'link-outline' as const,
  color: colors.accentOrange,
};

const LINKED_ICON: ActionOptionIcon = {
  ...BUDGET_LINKED_MARK_ICON,
  backgroundColor: colors.accentOrangeSoft,
  borderColor: colors.accentOrange,
};

/** Same rule as ⋮ → Linked (N): 2+ parent cards on one category. */
export function budgetShowsLinkedMark(linkedCount: number): boolean {
  return linkedCount >= 2;
}

export function budgetParentMenuItems(args: {
  showAdd: boolean;
  linkedCount: number;
}): BudgetParentMenuItem[] {
  const items: BudgetParentMenuItem[] = [];
  if (args.showAdd) {
    items.push({
      action: 'add-sub',
      label: 'Add sub-category',
      icon: ADD_ICON,
    });
  }
  if (args.linkedCount >= 2) {
    items.push({
      action: 'linked',
      label: `Linked (${args.linkedCount})`,
      icon: LINKED_ICON,
    });
  }
  return items;
}
