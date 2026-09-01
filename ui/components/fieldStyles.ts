import { StyleSheet } from 'react-native';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/** Horizontal inset for form control value text — single source of truth. */
export const fieldInputPaddingX = layout.fieldInputPaddingHorizontal;

/**
 * Typography for typed/selected values — change once, applies app-wide.
 * Pair with `fontSize.input` in tokens (size) and Manrope Medium (weight).
 */
export const fieldValueTypography = {
  fontFamily: fonts.medium,
  fontSize: fontSize.input,
  color: colors.textPrimary,
  letterSpacing: 0.4,
} as const;

/** Placeholder / empty value state inside a field. */
export const fieldValueMutedTypography = {
  ...fieldValueTypography,
  color: colors.textMuted,
} as const;

/** Prefix/suffix adornments (currency, #, %). */
export const fieldAdornmentTypography = {
  fontFamily: fonts.semibold,
  fontSize: fontSize.input,
  color: colors.textSoft,
} as const;

/**
 * Shared form-field chrome (TextField, SelectField, AmountField, DateField, …).
 * Change padding or shell styling here once; all fields pick it up.
 */
export const fieldStyles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  wrapDense: {
    marginBottom: 0,
  },
  /** Bordered row with value inset (TextField, SelectField, AmountField). */
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: colors.sheetScrim,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    paddingHorizontal: fieldInputPaddingX,
  },
  /**
   * Bordered row with side icon well (DateField, TimeField).
   * min/max lock height so Pressable wrappers cannot stretch the row
   * to parent flex height (Android Yoga).
   */
  shellAffordance: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: space[52],
    minHeight: space[52],
    maxHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: colors.sheetScrim,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  shellDisabled: {
    opacity: 0.55,
  },
  /** Value text inside shellAffordance (beside calendar/clock well). */
  affordanceInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingHorizontal: fieldInputPaddingX,
    ...fieldValueTypography,
    textAlignVertical: 'center',
    paddingVertical: 0,
    includeFontPadding: false,
  },
  /** TextField / multiline value area. */
  valueInput: {
    flex: 1,
    minWidth: 0,
    minHeight: space[48],
    ...fieldValueTypography,
    paddingVertical: space[12],
  },
  /** Read-only value row (AmountField, SelectField). */
  valueText: {
    ...fieldValueTypography,
  },
  valueTextFlex: {
    flex: 1,
    flexShrink: 1,
    ...fieldValueTypography,
    paddingVertical: space[12],
  },
  /**
   * Wrapping field values (long master names on transaction form).
   * One-line when short; shell grows when text needs more lines — no ellipsis.
   */
  valueTextWrap: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    ...fieldValueTypography,
    paddingVertical: space[12],
  },
  valueMuted: {
    color: colors.textMuted,
  },
  adornment: {
    ...fieldAdornmentTypography,
  },
  adornmentLeading: {
    ...fieldAdornmentTypography,
    marginRight: space[8],
  },
  adornmentAccent: {
    color: colors.primaryInk,
  },
  /**
   * Live billing-cycle / grace example under the field
   * (AccountForm + BillTrackerForm).
   */
  cycleLiveHint: {
    marginTop: -space[10],
    marginBottom: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
  },
  /** Search box: SearchQueryField (SelectField / Tags / Filters / Settings). */
  sheetSearch: {
    height: space[44],
    borderRadius: radii.md,
    borderWidth: 1.5,
    // Match form fields (`fieldBorder`) so the search well reads on navy sheets.
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: fieldInputPaddingX,
    ...fieldValueTypography,
    marginBottom: space[12],
  },
});
