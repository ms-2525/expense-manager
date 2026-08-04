/**
 * Shared native-stack header chrome for root-level detail screens
 * (accounts / transactions) and nested stacks (settings).
 *
 * Title spacing: equal gutters on both sides of the title
 * (`layout.headerTitleSideGap`, 5px) — back→title via HeaderBackButton margin,
 * title→actions via `stackHeaderActionsStyle.row` marginLeft (native-stack
 * ignores headerRightContainerStyle padding with custom titles).
 */

import { HeaderBackButton } from '@/ui/components/AppHeader';
import { StackHeaderTitle } from '@/ui/navigation/StackPathTitle';
import { colors, fonts, fontSize, layout } from '@/ui/theme/tokens';

/** Options applied to every stack that shows a native header. */
export const stackHeaderScreenOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.textPrimary,
  headerTitleStyle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
  },
  /**
   * Shrink long titles to fit the bar (statement periods, long account names).
   * Screens that set a custom `headerTitle` (path title, SMS inbox) override this.
   */
  headerTitle: ({ children }: { children: string }) => (
    <StackHeaderTitle>{children}</StackHeaderTitle>
  ),
  /**
   * Title takes the remaining middle width. Trailing gutter is on
   * headerRightContainerStyle (reliable with custom headerTitle).
   */
  headerTitleContainerStyle: {
    flexGrow: 1,
    flexShrink: 1,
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
