import { colors } from '../tokens';

describe('action blue tokens', () => {
  it('uses one official blue for CTA fill and glow/ring accents', () => {
    expect(colors.primary).toBe('#1c6cff');
    expect(colors.primaryBright).toBe(colors.primary);
    expect(colors.accentBlue).toBe(colors.primary);
  });
});
