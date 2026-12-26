/**
 * Transaction type chip row (Expense / Income / Transfer).
 * Extract-only from TransactionForm (R4).
 */

import { Text, View } from 'react-native';

import type { TransactionType } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { TYPE_OPTIONS } from '@/ui/components/transactionFormOptionLabels';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { moneyFlow } from '@/ui/theme/tokens';

type Props = {
  value: TransactionType;
  disabled: boolean;
  onSelect: (type: TransactionType) => void;
};

export function TransactionFormTypeChips({
  value,
  disabled,
  onSelect,
}: Props) {
  return (
    <View style={styles.typeRow}>
      {TYPE_OPTIONS.map((opt) => {
        const selected = value === opt.key;
        const chipFlow =
          opt.key === 'income'
            ? moneyFlow.income
            : opt.key === 'expense'
              ? moneyFlow.expense
              : moneyFlow.transfer;
        return (
          <AppPressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            disabled={disabled}
            onPress={() => onSelect(opt.key)}
            style={({ pressed }) => [
              styles.typeChip,
              selected && {
                backgroundColor: chipFlow.soft,
                borderColor: chipFlow.border,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text
              style={[
                styles.typeChipLabel,
                selected && { color: chipFlow.solid },
              ]}
            >
              {opt.label}
            </Text>
          </AppPressable>
        );
      })}
    </View>
  );
}
