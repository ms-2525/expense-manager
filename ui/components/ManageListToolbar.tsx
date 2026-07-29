/**
 * Shared Sort: A→Z | Z→A + Add for Settings manage lists
 * (Accounts, Account types, future masters) — PRD §28.4 manage-list row.
 */

import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type ManageListToolbarProps = {
  busy: boolean;
  addAccessibilityLabel: string;
  onAz: () => void;
  onZa: () => void;
  onAdd: () => void;
};

export const ManageListToolbar = memo(function ManageListToolbar({
  busy,
  addAccessibilityLabel,
  onAz,
  onZa,
  onAdd,
}: ManageListToolbarProps) {
  return (
    <View style={styles.toolbar}>
      <Text style={styles.toolbarLabel}>Sort:</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sort A to Z"
        onPress={onAz}
        disabled={busy}
        style={({ pressed }) => (pressed ? styles.toolBtnPressed : undefined)}
      >
        <View style={styles.toolBtnRing}>
          <Text style={styles.toolBtnLabel}>A→Z</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sort Z to A"
        onPress={onZa}
        disabled={busy}
        style={({ pressed }) => (pressed ? styles.toolBtnPressed : undefined)}
      >
        <View style={styles.toolBtnRing}>
          <Text style={styles.toolBtnLabel}>Z→A</Text>
        </View>
      </Pressable>
      <View style={styles.toolbarSpacer} />
      <HeaderIconButton
        icon="add"
        accessibilityLabel={addAccessibilityLabel}
        onPress={onAdd}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[8],
  },
  toolbarLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textMuted,
    marginRight: space[2],
  },
  toolBtnRing: {
    // Border on inner View — Android Pressable often drops outline borders.
    minHeight: space[40],
    paddingVertical: space[8],
    paddingHorizontal: space[14],
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.textMuted,
  },
  toolBtnPressed: {
    opacity: 0.75,
  },
  toolBtnLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  toolbarSpacer: {
    flex: 1,
  },
});
