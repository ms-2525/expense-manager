import { ScrollView, StyleSheet, Text } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { BudgetProjection } from '../domain';
import { BudgetFillRow } from './BudgetFillRow';
import { AppPressable } from '@/ui/components/AppPressable';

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
  rows: readonly BudgetProjection[];
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  onDismiss: () => void;
  onPressRow: (card: BudgetProjection) => void;
}) {
  return (
    <CenteredOverlay visible={visible} onDismiss={onDismiss}>
      <Text style={styles.title}>Linked budgets</Text>
      <ScrollView>
        {rows.map((card) => (
          <AppPressable
            key={card.id}
            accessibilityRole="button"
            onPress={() => onPressRow(card)}
            style={[styles.row, !card.active && styles.inactive]}
          >
            <BudgetFillRow
              card={card}
              currencySymbol={currencySymbol}
              amountFormat={amountFormat}
              dateFormat={dateFormat}
            />
          </AppPressable>
        ))}
      </ScrollView>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  row: {
    paddingVertical: space[10],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  inactive: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    borderRadius: 12,
    paddingHorizontal: space[8],
    marginBottom: space[8],
  },
});
