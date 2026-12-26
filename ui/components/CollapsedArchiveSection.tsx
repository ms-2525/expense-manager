/**
 * Collapsed Archive block — same dashed field as Analysis “View all categories”.
 * Home, Settings accounts, Cards.
 */

import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { MotionView } from '@/ui/motion';
import { space } from '@/ui/theme/tokens';

type CollapsedArchiveSectionProps = {
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export function archiveSectionToggleLabel(open: boolean, count: number): string {
  return open ? `Hide archive · ${count}` : `Show archive · ${count}`;
}

export function CollapsedArchiveSection({
  count,
  open,
  onToggle,
  children,
}: CollapsedArchiveSectionProps) {
  if (count <= 0) return null;

  const label = archiveSectionToggleLabel(open, count);

  return (
    <View style={styles.section}>
      <DashedFieldButton
        label={label}
        onPress={onToggle}
        accessibilityState={{ expanded: open }}
      />
      {open ? <MotionView style={styles.body}>{children}</MotionView> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: space[12],
  },
  body: {
    marginTop: space[10],
    gap: space[10],
  },
});
