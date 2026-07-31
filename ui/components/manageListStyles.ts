/**
 * Shared StyleSheet pieces for Settings manage-list screens.
 */

import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export const manageListStyles = StyleSheet.create({
  body: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Page-level helper under toolbar — same recipe as list subtext. */
  hint: {
    ...textStyles.subtext,
    marginBottom: space[12],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: space[24],
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: space[14],
    paddingVertical: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  fieldNote: {
    ...textStyles.subtext,
  },
});
