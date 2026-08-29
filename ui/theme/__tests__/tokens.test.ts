import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  colors,
  filterChipPaint,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  rgbaFromHex,
  settingsSectionAccents,
  space,
  textStyles,
} from '../tokens';

describe('action blue tokens', () => {
  it('splits fill primary from on-navy primaryInk', () => {
    expect(colors.primary).toBe('#1d4ed8');
    expect(colors.primaryInk).toBe('#6bb6ff');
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
  it('aliases accentBlue and switchGlyphOn to fill primary', () => {
    expect(colors.accentBlue).toBe(colors.primary);
    expect(colors.switchGlyphOn).toBe(colors.primary);
  });

  it('on-navy glow and button ring derive from primaryInk', () => {
    expect(settingsSectionAccents.data.border).toBe(colors.primaryGlow);
    expect(colors.primaryGlow).toBe(rgbaFromHex(colors.primaryInk, 0.35));
    expect(colors.btnPrimaryBorder).toBe(rgbaFromHex(colors.primaryInk, 0.45));
    expect(settingsSectionAccents.data.solid).toBe(colors.primaryInk);
  });
});

describe('blue filter chips', () => {
  it('idle labels use ink; selected fill stays primary', () => {
    expect(filterChipPaint.blue.label).toBe(colors.primaryInk);
    expect(filterChipPaint.blue.countText).toBe(colors.primaryInk);
    expect(filterChipPaint.blue.bgOn).toBe(colors.primaryA92);
    expect(filterChipPaint.blue.labelOn).toBe(colors.onPrimaryLabel);
  });
});

describe('money flow derives from polarity hexes', () => {
  it('income/expense/transfer borders are ladder rungs, not a second rgba copy', () => {
    expect(moneyFlow.income.border).toBe(colors.successA40);
    expect(moneyFlow.expense.border).toBe(colors.dangerA40);
    expect(moneyFlow.transfer.border).toBe(colors.slateA40);
  });
});

describe('iconSize named leftovers', () => {
  it('names tab 20, calculator key 26, media heroes 40/48', () => {
    expect(iconSize.tab).toBe(20);
    expect(iconSize.calculatorKey).toBe(26);
    expect(iconSize.mediaHero).toBe(40);
    expect(iconSize.mediaHeroLg).toBe(48);
  });
});

describe('account name pill type', () => {
  it('matches SMS inbox / posted txn list size (md 13)', () => {
    expect(textStyles.accountNamePill.fontSize).toBe(fontSize.md);
    expect(textStyles.accountNamePill.fontSize).toBe(13);
  });
});

describe('tailwind config mirrors tokens', () => {
  const tw = fs.readFileSync(
    path.join(__dirname, '../../../tailwind.config.js'),
    'utf8',
  );

  it('card and md radii match tokens', () => {
    expect(tw).toContain(`card: '${radii.card}px'`);
    expect(tw).toContain(`md: '${radii.md}px'`);
  });

  it('includes space 5 / 22 / 72 and fieldLabel', () => {
    expect(tw).toContain(`5: '${space[5]}px'`);
    expect(tw).toContain(`22: '${space[22]}px'`);
    expect(tw).toContain(`72: '${space[72]}px'`);
    expect(tw).toContain(`fieldLabel: '${fontSize.fieldLabel}px'`);
  });
});
