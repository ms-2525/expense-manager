/**
 * Small green filled circle + white tick — Home Last-txn, ledger kind row,
 * and account months hub / balance header.
 */

import { StyleSheet, View } from 'react-native';

import { colors } from '@/ui/theme/tokens';

/** Default diameter — Home Last-txn + ledger kind row. */
const DEFAULT_SIZE = 12;

type ReconciledCheckBadgeProps = {
  /** a11y label when the badge is meaningful alone (e.g. Home Last txn). */
  accessibilityLabel?: string;
  /**
   * Badge diameter in px. Pass the surrounding label’s fontSize when the
   * tick should match title / balance text.
   */
  size?: number;
};

export function ReconciledCheckBadge({
  accessibilityLabel = 'Reconciled',
  size = DEFAULT_SIZE,
}: ReconciledCheckBadgeProps) {
  const scale = size / DEFAULT_SIZE;
  const tickW = 4 * scale;
  const tickH = 7 * scale;
  const stroke = Math.max(1.2, 1.6 * scale);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
        },
      ]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="image"
    >
      <View
        style={[
          styles.tick,
          {
            width: tickW,
            height: tickH,
            marginTop: -1 * scale,
            borderBottomWidth: stroke,
            borderRightWidth: stroke,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    backgroundColor: colors.reconciledMark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  /** Border L rotated 45° — thicker stroke than Ionicons at this size. */
  tick: {
    borderColor: colors.textPrimary,
    transform: [{ rotate: '45deg' }],
  },
});
