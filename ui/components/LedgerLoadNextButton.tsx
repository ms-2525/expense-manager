/**
 * Centered “Load next N” footer for recent transaction lists (global + ledger).
 */

import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  RECENT_TXN_PAGE_SIZE,
  recentTxnLoadNextLabel,
} from '@/ui/components/recentTxnPaging';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

type LedgerLoadNextButtonProps = {
  onPress: () => void;
  /** Defaults to shared `RECENT_TXN_PAGE_SIZE`. */
  pageSize?: number;
};

export function LedgerLoadNextButton({
  onPress,
  pageSize = RECENT_TXN_PAGE_SIZE,
}: LedgerLoadNextButtonProps) {
  return (
    <View style={styles.wrap}>
      <AppPressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.label}>{recentTxnLoadNextLabel(pageSize)}</Text>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: layout.screenHorizontalPadding,
    alignItems: 'center',
    marginTop: space[6],
    marginBottom: space[12],
  },
  button: {
    alignItems: 'center',
    paddingVertical: space[10],
    paddingHorizontal: space[24],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  pressed: {
    opacity: 0.88,
  },
});
