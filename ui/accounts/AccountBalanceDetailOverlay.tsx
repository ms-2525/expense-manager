/**
 * Read-only balance popup opened from the account header Remaining line.
 * Rows come from `accountBalanceDetailRows` — this view does not choose them.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AccountBalanceDetailRow } from '@/ui/accounts/accountBalanceDetail';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { CycleLiveHint } from '@/ui/components/CycleLiveHint';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import {
  OverlaySheetFooter,
  SelectSheetTitle,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import {
  moneyColor,
  moneyColorRoleForMinor,
} from '@/ui/presentation';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

export function AccountBalanceDetailOverlay({
  visible,
  accountName,
  rows,
  onDismiss,
}: {
  visible: boolean;
  accountName: string;
  rows: readonly AccountBalanceDetailRow[];
  onDismiss: () => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <OverlaySheetFooter>
          <Button label="Close" variant="secondary" onPress={onDismiss} />
        </OverlaySheetFooter>
      }
    >
      <SelectSheetTitle title={accountName} />
      {rows.map((row) => (
        <DetailRow key={row.key} row={row} />
      ))}
    </CenteredOverlay>
  );
}

function DetailRow({ row }: { row: AccountBalanceDetailRow }) {
  const valueColor =
    row.colorMinor == null
      ? undefined
      : moneyColor(moneyColorRoleForMinor(row.colorMinor));
  return (
    <View>
      <View style={fieldStyles.wrap}>
        <FieldLabel label={row.label} />
        <View
          style={fieldStyles.shell}
          accessibilityRole="text"
          accessibilityLabel={detailAccessibilityLabel(row)}
        >
          <Text
            style={[
              fieldStyles.valueTextFlex,
              row.muted && fieldStyles.valueMuted,
              valueColor != null && { color: valueColor },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {row.value}
            {row.shortfallText ? (
              <Text style={styles.shortfall}>
                {` (${row.shortfallText} short)`}
              </Text>
            ) : null}
          </Text>
        </View>
      </View>
      <CycleLiveHint>{row.hint}</CycleLiveHint>
    </View>
  );
}

function detailAccessibilityLabel(row: AccountBalanceDetailRow): string {
  if (row.shortfallText) {
    return `${row.label} ${row.value} (${row.shortfallText} short)`;
  }
  return `${row.label} ${row.value}`;
}

const styles = StyleSheet.create({
  shortfall: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
