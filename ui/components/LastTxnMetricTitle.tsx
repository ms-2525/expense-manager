/**
 * Last-txn well title: `LAST TXN (3 days ago)` + optional reconciled tick.
 * Hint copy/colour = {@link RelativeDayHint} (same as New Transaction date).
 * Option A: tick never shrinks; only the purple `(…)` scales down if tight.
 * Home (centered) + Settings → Accounts (start). Do not fork a second title.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { lastTxnMetricTitleA11y } from '@/ui/components/lastTxnMetricTitleLabel';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type LastTxnMetricTitleProps = {
  lastTxnIso: string | null | undefined;
  reconciled?: boolean;
  /** Home well is centered; Settings cells stay start-aligned. */
  align?: 'center' | 'start';
  style?: StyleProp<ViewStyle>;
};

export function LastTxnMetricTitle({
  lastTxnIso,
  reconciled = false,
  align = 'start',
  style,
}: LastTxnMetricTitleProps) {
  return (
    <View
      style={[
        styles.row,
        align === 'center' ? styles.rowCenter : styles.rowStart,
        style,
      ]}
      accessibilityLabel={lastTxnMetricTitleA11y(lastTxnIso, reconciled)}
    >
      <Text style={styles.key} numberOfLines={1}>
        Last txn
      </Text>
      {lastTxnIso ? (
        <Text
          style={styles.hintSlot}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.55}
        >
          {' ('}
          <RelativeDayHint iso={lastTxnIso} />
          {')'}
        </Text>
      ) : null}
      {reconciled ? <ReconciledCheckBadge /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    width: '100%',
    minWidth: 0,
  },
  rowCenter: {
    justifyContent: 'center',
  },
  rowStart: {
    justifyContent: 'flex-start',
  },
  key: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  /** Shrinks first when the tick + long count cannot fit. */
  hintSlot: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
});
