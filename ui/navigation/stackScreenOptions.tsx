/**
 * Shared native-stack header chrome for root-level detail screens
 * (accounts / transactions) and nested stacks (settings).
 */

import { HeaderBackButton } from '@/ui/components/AppHeader';
import { colors, fonts, fontSize, layout } from '@/ui/theme/tokens';

/** Options applied to every stack that shows a native header. */
export const stackHeaderScreenOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.textPrimary,
  headerTitleStyle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
  },
  headerShadowVisible: false,
  headerBackTitle: 'Back',
  headerBackButtonDisplayMode: 'minimal' as const,
  /**
   * Left-aligned title so it sits after the back control.
   * Centered titles ignore left-container padding (looked like “no UI change”).
   */
  headerTitleAlign: 'left' as const,
  headerLeftContainerStyle: {
    paddingLeft: layout.screenHorizontalPadding,
  },
  headerRightContainerStyle: {
    paddingRight: layout.screenHorizontalPadding,
  },
  /** Same circular ring as Search / Add — one place to restyle all back arrows. */
  headerLeft: ({ canGoBack }: { canGoBack?: boolean }) =>
    canGoBack ? <HeaderBackButton /> : null,
  contentStyle: { backgroundColor: colors.background },
};
