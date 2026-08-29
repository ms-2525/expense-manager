/**
 * Shared Sort: A→Z | Z→A + optional secondary + Add for Settings manage lists
 * (Accounts, Account types, masters) — PRD §28.4 manage-list row.
 */

import { type ComponentProps, memo } from 'react';
import {StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/ui/components/AppPressable';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type ManageListToolbarProps = {
  busy: boolean;
  onAz: () => void;
  onZa: () => void;
  /** Primary + — required unless hideAdd. */
  addAccessibilityLabel?: string;
  onAdd?: () => void;
  /**
   * Optional action immediately left of + (e.g. open subcategories from Categories).
   */
  secondaryIcon?: ComponentProps<typeof Ionicons>['name'];
  secondaryAccessibilityLabel?: string;
  onSecondary?: () => void;
  /** Type-to-find — same Search… field as pickers. Icon left of secondary / +. */
  onSearch?: () => void;
  searchActive?: boolean;
  /** When true, hide the primary + button (group-level add only). */
  hideAdd?: boolean;
};

export const ManageListToolbar = memo(function ManageListToolbar({
  busy,
  addAccessibilityLabel,
  onAz,
  onZa,
  onAdd,
  secondaryIcon,
  secondaryAccessibilityLabel,
  onSecondary,
  onSearch,
  searchActive = false,
  hideAdd = false,
}: ManageListToolbarProps) {
  const showSecondary =
    secondaryIcon != null &&
    onSecondary != null &&
    secondaryAccessibilityLabel != null;
  const showAdd =
    !hideAdd && onAdd != null && addAccessibilityLabel != null;

  return (
    <View style={styles.toolbar}>
      <Text style={styles.toolbarLabel}>Sort:</Text>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Sort A to Z"
        onPress={onAz}
        disabled={busy}
        style={({ pressed }) => (pressed ? styles.toolBtnPressed : undefined)}
      >
        <View style={styles.toolBtnRing}>
          <Text style={styles.toolBtnLabel}>A→Z</Text>
        </View>
      </AppPressable>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Sort Z to A"
        onPress={onZa}
        disabled={busy}
        style={({ pressed }) => (pressed ? styles.toolBtnPressed : undefined)}
      >
        <View style={styles.toolBtnRing}>
          <Text style={styles.toolBtnLabel}>Z→A</Text>
        </View>
      </AppPressable>
      <View style={styles.toolbarSpacer} />
      {onSearch ? (
        <HeaderIconButton
          icon="search"
          accessibilityLabel={searchActive ? 'Close search' : 'Search'}
          onPress={onSearch}
          disabled={busy}
          iconColor={searchActive ? colors.primaryInk : undefined}
        />
      ) : null}
      {showSecondary ? (
        <HeaderIconButton
          icon={secondaryIcon}
          accessibilityLabel={secondaryAccessibilityLabel}
          onPress={onSecondary}
        />
      ) : null}
      {showAdd ? (
        <HeaderIconButton
          icon="add-outline"
          accessibilityLabel={addAccessibilityLabel}
          onPress={onAdd}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[10],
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
