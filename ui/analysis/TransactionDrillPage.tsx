/**
 * Full-page drill transaction list — replaces the old transaction popup.
 * Native stack header owns the title; the body carries subtitle/count, list,
 * optional sticky footer, and inline refresh error.
 */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

import {
  TransactionDrillList,
  type TransactionDrillListProps,
} from './TransactionDrillList';

type Props = Omit<TransactionDrillListProps, 'variant' | 'showTitle' | 'style'> & {
  error?: string | null;
  /** Sticky action row under the list (Budget Edit budget). */
  footer?: ReactNode;
};

export function TransactionDrillPage({ error, footer, ...listProps }: Props) {
  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.screen}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TransactionDrillList
        {...listProps}
        variant="page"
        showTitle={false}
        style={styles.list}
      />
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flex: 1 },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  footer: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
});
