/**
 * Parent / leftover tap: each sub’s signed net in the clip, then Show all.
 * Chrome = select-sheet pad + shared `BudgetSheetHead` (same as pace) + dashed field.
 * Row amount must not use `sheetRowLabel` (`flex: 1` would clip the name).
 * Rows use overlay CTA pressables so taps fire under GestureHandlerRootView.
 */
import { StyleSheet, Text, View } from 'react-native';

import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import { AppPressable, FORM_ACTION_PRESS_PROPS } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

import type { BudgetBreakupRow } from './budgetCardLines';
import {
  BudgetSheetHead,
  type BudgetSheetEnvelope,
} from './BudgetSheetHead';

export function BudgetBreakupSheet({
  visible,
  title,
  titleIcon,
  grainLabel,
  envelope,
  rows,
  currencySymbol,
  amountFormat,
  onDismiss,
  onShowAll,
  onPressRow,
  onEdit,
}: {
  visible: boolean;
  title: string;
  titleIcon?: string | null;
  grainLabel?: string | null;
  envelope?: BudgetSheetEnvelope | null;
  rows: readonly BudgetBreakupRow[];
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  onDismiss: () => void;
  onShowAll: () => void;
  onPressRow: (row: BudgetBreakupRow) => void;
  onEdit?: () => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        onEdit ? (
          <View style={styles.sheetFooter}>
            <Button label="Edit budget" variant="primary" onPress={onEdit} />
          </View>
        ) : undefined
      }
    >
      <BudgetSheetHead
        title={title}
        titleIcon={titleIcon}
        grainLabel={grainLabel}
        envelope={envelope}
        currencySymbol={currencySymbol}
        amountFormat={amountFormat}
      />
      {rows.map((row) => {
        const amount = formatMoneyMinor(
          row.netMinor,
          currencySymbol,
          amountFormat,
        ).text;
        const emoji = resolveMasterEmoji(row.icon);
        return (
          <AppPressable
            key={row.subcategoryId}
            {...FORM_ACTION_PRESS_PROPS}
            accessibilityRole="button"
            accessibilityLabel={`${row.name} ${amount}`}
            onPress={() => onPressRow(row)}
            style={selectSheetStyles.sheetRow}
          >
            <View style={styles.rowStart} pointerEvents="none">
              {emoji ? <LeadingEmoji emoji={emoji} /> : null}
              <Text style={selectSheetStyles.sheetRowLabel} numberOfLines={1}>
                {row.name}
              </Text>
            </View>
            <View style={selectSheetStyles.sheetRowEnd} pointerEvents="none">
              <Text style={styles.amount}>{amount}</Text>
            </View>
          </AppPressable>
        );
      })}
      <DashedFieldButton
        label="Show all transactions"
        onPress={onShowAll}
        style={styles.showAll}
      />
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  /** Same start cluster as ActionOptionSheet (icon + label, label may shrink). */
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    flex: 1,
    minWidth: 0,
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textSoft,
    flexShrink: 0,
  },
  showAll: {
    marginTop: space[6],
  },
  sheetFooter: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
});
