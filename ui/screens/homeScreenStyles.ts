import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export const HOME_WIDGET_GAP = space[8];
export const HOME_SCREEN_PAD = space[16];

export const homeScreenStyles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.88,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },
  periodField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: space[40],
    borderRadius: radii.md,
    backgroundColor: '#2a303c',
    borderWidth: 1.5,
    borderColor: 'rgba(200, 210, 225, 0.18)',
    paddingHorizontal: space[12],
    marginBottom: space[12],
  },
  periodText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  sheet: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingVertical: space[12],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
  },
  sheetRowSelected: {
    backgroundColor: 'rgba(28, 108, 255, 0.32)',
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
  },
  sheetRowText: {
    flex: 1,
    minWidth: 0,
  },
  sheetRowLabel: {
    ...textStyles.titleAboveSubtext,
  },
  sheetRowLabelSelected: {
    color: colors.primaryBright,
  },
  sheetRowHint: {
    ...textStyles.subtext,
    marginTop: space[2],
  },
  checkSpacer: {
    width: 20,
  },
  widgetBlock: {
    marginBottom: space[16],
  },
  widgetPage: {
    flexDirection: 'row',
    gap: HOME_WIDGET_GAP,
  },
  widget: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[10],
    paddingHorizontal: space[10],
    minHeight: space[72],
    justifyContent: 'center',
  },
  widgetLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  widgetValue: {
    marginTop: space[4],
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xl,
    letterSpacing: -0.4,
  },
  widgetHint: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space[6],
    marginTop: space[10],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.strokeStrong,
  },
  dotActive: {
    width: 14,
    backgroundColor: colors.primaryBright,
  },
  sectionHead: {
    alignItems: 'center',
    marginBottom: space[10],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stack: {
    gap: space[6],
  },
});
