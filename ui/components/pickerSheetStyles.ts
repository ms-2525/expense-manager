import { StyleSheet } from 'react-native';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/** Time wheel row height — keep in sync with TimeWheelColumn. */
export const TIME_WHEEL_ROW = 44;
/** Visible rows in the wheel window (odd so one is centered). */
export const TIME_WHEEL_VISIBLE_ROWS = 5;

/**
 * Shared chrome for DateField / TimeField picker sheets.
 * Keep layout tokens here so both pickers stay visually aligned (DRY).
 */
export const pickerSheetStyles = StyleSheet.create({
  sheet: {
    paddingBottom: space[16],
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[10],
  },
  toolbarBtn: {
    flexShrink: 0,
    minWidth: space[72],
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textSoft,
  },
  /** Type-to-edit row under the toolbar. */
  typeBlock: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  typeError: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  body: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[16],
  },
  footerBtn: {
    flex: 1,
  },
  /**
   * Closed field value (read-only display; whole row opens sheet).
   * Visual only — parent owns a single full-row press layer.
   */
  closedValue: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingHorizontal: layout.fieldInputPaddingHorizontal,
    justifyContent: 'center',
  },
  closedValueText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.input,
    color: colors.textPrimary,
    includeFontPadding: false,
  },
  closedValueMuted: {
    color: colors.textMuted,
  },
  closedPressed: {
    opacity: 0.88,
  },
  /**
   * One full-row hit layer over the fixed-height shell (icon + text).
   * Child fill view ensures Android hits the whole rectangle.
   */
  closedHit: {
    ...StyleSheet.absoluteFill,
  },
  closedHitFill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  /** Time wheels — shared polish. */
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
  },
  colon: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.textSoft,
    marginTop: space[20],
  },
  wheelCol: {
    flex: 1,
    maxWidth: 120,
    alignItems: 'center',
  },
  wheelColNarrow: {
    maxWidth: 88,
  },
  wheelLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[6],
    minHeight: 16,
  },
  /** Visible window: 5 rows; center row is the selection band. */
  wheelList: {
    height: TIME_WHEEL_ROW * TIME_WHEEL_VISIBLE_ROWS,
    width: '100%',
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  wheelCenterBand: {
    position: 'absolute',
    left: space[4],
    right: space[4],
    top: TIME_WHEEL_ROW * 2,
    height: TIME_WHEEL_ROW,
    borderRadius: radii.sm,
    zIndex: 1,
  },
  /** Absolutely placed looping-wheel row (transform from the top of the window). */
  wheelItemAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: TIME_WHEEL_ROW,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.lg,
    color: colors.textMuted,
  },
  wheelItemTextOn: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
});
