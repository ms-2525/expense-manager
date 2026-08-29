/**
 * Shared chrome for `DashedFieldButton` only — Recent Transactions,
 * View all, Load next, Archive toggle, etc.
 *
 * Soft blue wash matches `LedgerDaySectionHeader` day pill; border stays
 * dashed `strokeStrong` (action fields, not the solid day-label pill).
 */

import { Platform, StyleSheet } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export const DASHED_BUTTON_BORDER_WIDTH = 1.5;

/** Wash + glow from ledger day pill — shape/padding stay dashed-field defaults. */
const dayPillWash = Platform.select({
  ios: {
    backgroundColor: colors.primarySoft,
    shadowColor: colors.primaryInk,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
  },
  android: {
    elevation: 3,
    backgroundColor: colors.primaryA22,
  },
  default: {
    backgroundColor: colors.primarySoft,
    shadowColor: colors.primaryInk,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
});

export const dashedButtonChrome = StyleSheet.create({
  field: {
    paddingVertical: space[10],
    borderRadius: radii.md,
    borderWidth: DASHED_BUTTON_BORDER_WIDTH,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    ...dayPillWash,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
    includeFontPadding: false,
  },
});
