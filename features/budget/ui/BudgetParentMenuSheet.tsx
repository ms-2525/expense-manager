/**
 * Parent-card ⋮ actions. Shared ActionOptionSheet (same chrome as Attach).
 * Do not nest Modal under the Budget scroll.
 */
import { ActionOptionSheet } from '@/ui/components/ActionOptionSheet';

import type {
  BudgetParentMenuAction,
  BudgetParentMenuItem,
} from './budgetParentMenu';

export function BudgetParentMenuSheet({
  visible,
  title,
  items,
  onDismiss,
  onSelect,
}: {
  visible: boolean;
  title: string;
  items: readonly BudgetParentMenuItem[];
  onDismiss: () => void;
  onSelect: (action: BudgetParentMenuAction) => void;
}) {
  return (
    <ActionOptionSheet
      visible={visible}
      title={title}
      options={items.map((item) => ({
        key: item.action,
        label: item.label,
        icon: item.icon,
      }))}
      onDismiss={onDismiss}
      onSelect={onSelect}
    />
  );
}
