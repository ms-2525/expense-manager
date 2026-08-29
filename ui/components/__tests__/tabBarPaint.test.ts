import { colors } from '@/ui/theme/tokens';

import {
  TAB_BAR_ACCENTS,
  TAB_BAR_PILL_BLACK,
  tabBarAccent,
  tabBarItemPaint,
} from '../tabBarPaint';

describe('tabBarItemPaint', () => {
  it('maps each tab to the Copilot section-chip hue', () => {
    expect(TAB_BAR_ACCENTS).toEqual({
      index: colors.primaryInk,
      transactions: colors.accentPurpleDeep,
      analysis: colors.accentPink,
      budget: colors.accentGreen,
      cards: colors.accentOrange,
      settings: colors.textPrimary,
    });
  });

  it('never uses overspend red as a tab colour', () => {
    expect(Object.values(TAB_BAR_ACCENTS)).not.toContain(colors.accentRed);
    expect(Object.values(TAB_BAR_ACCENTS)).not.toContain(colors.moneyNegative);
  });

  it('paints inactive icons in the tab accent on the black pill', () => {
    const home = tabBarItemPaint('index', false);
    expect(home.faceFill).toBe(TAB_BAR_PILL_BLACK);
    expect(home.glyph).toBe(colors.primaryInk);
  });

  it('fills the active pill with the tab accent and a light glyph', () => {
    const budget = tabBarItemPaint('budget', true);
    expect(budget.faceFill).toBe(colors.accentGreen);
    expect(budget.glyph).toBe(colors.textPrimary);
  });

  it('treats Settings as a metal chip (light fill, navy glyph)', () => {
    const idle = tabBarItemPaint('settings', false);
    expect(idle.glyph).toBe(colors.textSoft);
    const on = tabBarItemPaint('settings', true);
    expect(on.faceFill).toBe(colors.textPrimary);
    expect(on.glyph).toBe(colors.background);
  });

  it('fills the focused Home pill with fill primary, not ink', () => {
    const home = tabBarItemPaint('index', true);
    expect(home.faceFill).toBe(colors.primary);
    expect(home.glyph).toBe(colors.textPrimary);
  });

  it('exposes the same accent for tab-root titles as for idle glyphs', () => {
    expect(tabBarAccent('index')).toBe(colors.primaryInk);
    expect(tabBarAccent('transactions')).toBe(colors.accentPurpleDeep);
    expect(tabBarAccent('analysis')).toBe(colors.accentPink);
    expect(tabBarAccent('budget')).toBe(colors.accentGreen);
    expect(tabBarAccent('cards')).toBe(colors.accentOrange);
    expect(tabBarAccent('settings')).toBe(colors.textPrimary);
  });

  it('falls back to on-navy ink for an unknown route', () => {
    expect(tabBarAccent('unknown')).toBe(colors.primaryInk);
  });
});
