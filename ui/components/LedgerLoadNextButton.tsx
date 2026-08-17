/**
 * “Load next N” footer — same dashed field as Archive / Analysis View all.
 * Global Recent, search, account Recent, Analysis transaction sheet.
 */

import { StyleSheet, View } from 'react-native';

import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import {
  RECENT_TXN_PAGE_SIZE,
  recentTxnLoadNextLabel,
} from '@/ui/components/recentTxnPaging';
import { layout, space } from '@/ui/theme/tokens';

type LedgerLoadNextButtonProps = {
  onPress: () => void;
  /** Defaults to shared `RECENT_TXN_PAGE_SIZE`. */
  pageSize?: number;
  /**
   * Re-inset bleed lists (global Recent, search, account Recent).
   * Sheets already padded: pass false so the dashed field matches card width.
   */
  bleedHorizontal?: boolean;
};

export function LedgerLoadNextButton({
  onPress,
  pageSize = RECENT_TXN_PAGE_SIZE,
  bleedHorizontal = true,
}: LedgerLoadNextButtonProps) {
  return (
    <View style={[styles.wrap, bleedHorizontal && styles.bleedInset]}>
      <DashedFieldButton
        label={recentTxnLoadNextLabel(pageSize)}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: space[6],
    marginBottom: space[12],
  },
  bleedInset: {
    // Lists use bleedHorizontal — re-inset to Screen L/R like Archive.
    paddingHorizontal: layout.screenHorizontalPadding,
  },
});
