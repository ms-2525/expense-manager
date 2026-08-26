import { colors } from '@/ui/theme/tokens';

/**
 * Inactive pill face. Tab-bar local (`colors.tabBarPillBlack`) —
 * not a canvas token. Do not swap for `colors.background`.
 */
export const TAB_BAR_PILL_BLACK = colors.tabBarPillBlack;

/**
 * Copilot Money section-chip hues on the floating tab bar.
 *
 * Meaning (same palette as Settings groups — do not invent hex):
 * Home blue = interactive / Data; Transactions deep purple (`accentPurpleDeep`)
 * so the idle icon reads on the black chip; Analysis pink = Copilot tags; Budget green = on-track /
 * Masters; Cards orange = due / investment / Display; Settings metal =
 * chrome, not a category. Never `accentRed` (overspend / danger).
 */
export const TAB_BAR_ACCENTS = {
  index: colors.accentBlue,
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
  return colors.accentBlue;
}

export function tabBarItemPaint(routeName: string, focused: boolean) {
  const accent = tabBarAccent(routeName);
  const metal = routeName === 'settings';
  if (focused) {
    return {
      accent,
      faceFill: accent,
      glyph: metal ? colors.background : colors.textPrimary,
    };
  }
  return {
    accent,
    faceFill: TAB_BAR_PILL_BLACK,
    glyph: metal ? colors.textSoft : accent,
  };
}
