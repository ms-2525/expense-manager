import { StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { groupCardBoxStyles } from '@/ui/components/groupCardBox';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { space } from '@/ui/theme/tokens';

import { formatBudgetGrainLabel } from '../domain';
import { BudgetFillRow } from './BudgetFillRow';
import { BudgetPill } from './BudgetPill';
import type { BudgetPaintCard } from './budgetPaint';

export function BudgetLinkedSheet({
  visible,
  rows,
  currencySymbol,
  amountFormat,
  dateFormat,
  onDismiss,
  onPressRow,
}: {
  visible: boolean;
  rows: readonly BudgetPaintCard[];
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  onDismiss: () => void;
  onPressRow: (card: BudgetPaintCard) => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>Linked budgets</Text>
      <View style={styles.list}>
        {rows.map((card) => {
          const grain = formatBudgetGrainLabel(card.grain);
          return (
            <AppPressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={`${grain} ${card.name} budget`}
              onPress={() => onPressRow(card)}
              style={[
                groupCardBoxStyles.box,
                !card.active && styles.inactive,
              ]}
            >
              <View style={styles.grainRow}>
                <BudgetPill label={grain} />
              </View>
              <BudgetFillRow
                card={card}
                currencySymbol={currencySymbol}
                amountFormat={amountFormat}
                dateFormat={dateFormat}
                showInactiveChip={!card.active}
              />
            </AppPressable>
          );
        })}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[12] },
  grainRow: {
    alignItems: 'center',
  },
  inactive: {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
});
