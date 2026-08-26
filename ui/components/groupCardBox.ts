/**
 * Outer parent box — Settings → Subcategories, Budget groups, tracker cycle log.
 * Darker `surface` shell. Inner rows stay GradientSurface `custom` (lighter).
 */

import { StyleSheet } from 'react-native';

import { colors, radii, space } from '@/ui/theme/tokens';

export const groupCardBoxStyles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[12],
    gap: space[10],
  },
  /** Title row + trailing control (add ring, toggle). Hairline under it. */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingBottom: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  headerTitle: { flex: 1, minWidth: 0 },
  /** Padding on inner GradientSurface `custom` rows (Budget slices, payments). */
  inner: {
    paddingVertical: space[8],
    paddingHorizontal: space[10],
  },
  /** Scroll-into-view flash — Settings → Subcategories and Budget Linked. */
  highlighted: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
});
