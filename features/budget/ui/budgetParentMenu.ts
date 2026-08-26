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
  color: colors.primaryBright,
  backgroundColor: colors.primarySoft,
  borderColor: colors.primaryBright,
};

const LINKED_ICON: ActionOptionIcon = {
  name: 'link-outline',
  color: colors.accentOrange,
  backgroundColor: colors.accentOrangeSoft,
  borderColor: colors.accentOrange,
};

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
