import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/ui/theme/tokens';

type CardsColumnStripProps = {
  children: ReactNode;
  columns?: 2 | 3;
};

/**
 * Full-height solid vertical separators between equal columns
 * (hub amounts / limit / open statement triple).
 */
export function CardsColumnStrip({
  children,
}: CardsColumnStripProps) {
  const items = Children.toArray(children);
  return (
    <View style={styles.row}>
      {items.map((child, i) => (
        <View
          key={i}
          style={[styles.cell, i > 0 && styles.cellBorder]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cell: {
    flex: 1,
    paddingHorizontal: space[4],
    minWidth: 0,
  },
  cellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: colors.fieldBorder,
    borderStyle: 'solid',
  },
});
