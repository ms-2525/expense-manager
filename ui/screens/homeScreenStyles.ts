import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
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
