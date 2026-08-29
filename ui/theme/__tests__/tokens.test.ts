import {
  colors,
  moneyFlow,
  rgbaFromHex,
  settingsSectionAccents,
} from '../tokens';

describe('action blue tokens', () => {
  it('uses one official blue for CTA fill and glow/ring accents', () => {
    expect(colors.primary).toBe('#1c6cff');
    expect(colors.accentBlue).toBe(colors.primary);
  });
});

describe('rgbaFromHex', () => {
  it('formats current primary hex as today’s glow and ladder rungs', () => {
    expect(rgbaFromHex('#1c6cff', 0.35)).toBe('rgba(28, 108, 255, 0.35)');
    expect(rgbaFromHex('#1c6cff', 0.08)).toBe('rgba(28, 108, 255, 0.08)');
    expect(rgbaFromHex('#1c6cff', 0.4)).toBe('rgba(28, 108, 255, 0.40)');
  });

  it('a different hex changes the rgba', () => {
    expect(rgbaFromHex('#ff0000', 0.35)).toBe('rgba(255, 0, 0, 0.35)');
    expect(rgbaFromHex('#ff0000', 0.35)).not.toBe(rgbaFromHex('#1c6cff', 0.35));
  });
});

describe('derived everyday-blue roles', () => {
  it('aliases accentBlue and switchGlyphOn to primary', () => {
    expect(colors.accentBlue).toBe(colors.primary);
    expect(colors.switchGlyphOn).toBe(colors.primary);
  });

  it('Settings Data border is the same derived 0.35 as primaryGlow', () => {
    expect(settingsSectionAccents.data.border).toBe(colors.primaryGlow);
    expect(colors.primaryGlow).toBe(rgbaFromHex(colors.primary, 0.35));
  });
});

describe('money flow derives from polarity hexes', () => {
  it('income/expense/transfer borders are ladder rungs, not a second rgba copy', () => {
    expect(moneyFlow.income.border).toBe(colors.successA40);
    expect(moneyFlow.expense.border).toBe(colors.dangerA40);
    expect(moneyFlow.transfer.border).toBe(colors.slateA40);
  });
});
