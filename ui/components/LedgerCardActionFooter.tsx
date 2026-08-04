/**
 * Action footer attached under a ledger / SMS candidate card.
 * Shared chrome for SMS inbox + recurring catch-up (DRY with SmsInboxRowActions).
 */

import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, space } from '@/ui/theme/tokens';

type LedgerCardActionFooterProps = {
  children: ReactNode;
};

/** Bottom strip that visually joins the card above (flat top, rounded bottom). */
export function LedgerCardActionFooter({
  children,
}: LedgerCardActionFooterProps) {
  return (
    <View style={styles.footer}>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: -1.5,
    paddingHorizontal: space[10],
    paddingTop: space[8],
    paddingBottom: space[8],
    borderWidth: 1.5,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(197, 208, 224, 0.28)',
    borderColor: colors.strokeStrong,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
  },
});
