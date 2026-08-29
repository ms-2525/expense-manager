import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { iconSize } from '@/ui/theme/tokens';

import { BUDGET_LINKED_MARK_ICON } from './budgetParentMenu';

/** Display-only hint that the category has 2+ parent budgets. Open Linked from ⋮. */
export function BudgetLinkedMark() {
  return (
    <View
      accessibilityLabel="Linked budgets"
      accessibilityRole="image"
      importantForAccessibility="yes"
    >
      <Ionicons
        name={BUDGET_LINKED_MARK_ICON.name}
        size={iconSize.chevron}
        color={BUDGET_LINKED_MARK_ICON.color}
      />
    </View>
  );
}
