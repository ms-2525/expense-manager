/**
 * Multi-select of categories that have budgets. FilterChip boxes, wrapping
 * (transaction filter chip row). Tone is worst grain on that category.
 */

import { StyleSheet, Text, View } from 'react-native';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  FilterChip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { space } from '@/ui/theme/tokens';

export function BudgetCategoryFilterSheet({
  visible,
  chips,
  selectedKeys,
  onToggle,
  onDismiss,
}: {
  visible: boolean;
  chips: readonly FilterChipItem[];
  selectedKeys: readonly string[];
  onToggle: (key: string) => void;
  onDismiss: () => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>Categories</Text>
      <View style={styles.chipRow}>
        {chips.map((chip) => (
          <FilterChip
            key={chip.key}
            chip={chip}
            selected={selectedKeys.includes(chip.key)}
            onPress={() => onToggle(chip.key)}
          />
        ))}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
  },
});
