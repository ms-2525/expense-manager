import { colors } from '@/ui/theme/tokens';

/**
 * Inactive pill face. Tab-bar local (`colors.tabBarPillBlack`) —
 * not a canvas token. Do not swap for `colors.background`.
 */
export const TAB_BAR_PILL_BLACK = colors.tabBarPillBlack;

/**
 * Copilot Money section-chip hues on the floating tab bar.
 *
 * Home idle glyph + header title = `primaryInk` (on-navy). Focused Home
 * face is `colors.primary` (dark fill). Other tabs use their accent for both.
 * Transactions deep purple; Analysis pink; Budget green; Cards orange;
 * Settings metal. Pill fills never use `accentRed` (overspend / danger).
 * The Cards pending-count circle is the exception (`colors.accentRed`).
 */
export const TAB_BAR_ACCENTS = {
  index: colors.primaryInk,
  transactions: colors.accentPurpleDeep,
  analysis: colors.accentPink,
  budget: colors.accentGreen,
  cards: colors.accentOrange,
  settings: colors.textPrimary,
} as const;

export type TabBarAccentRoute = keyof typeof TAB_BAR_ACCENTS;

export function tabBarAccent(routeName: string): string {
  if (routeName in TAB_BAR_ACCENTS) {
    return TAB_BAR_ACCENTS[routeName as TabBarAccentRoute];
  }
  return colors.primaryInk;
}

export function tabBarItemPaint(routeName: string, focused: boolean) {
  const accent = tabBarAccent(routeName);
  const metal = routeName === 'settings';
  if (focused) {
    return {
      accent,
      faceFill: routeName === 'index' ? colors.primary : accent,
      glyph: metal ? colors.background : colors.textPrimary,
    };
  }
  return {
    accent,
    faceFill: TAB_BAR_PILL_BLACK,
    glyph: metal ? colors.textSoft : accent,
  };
}
