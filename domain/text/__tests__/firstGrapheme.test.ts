import { firstGrapheme } from '../firstGrapheme';

describe('firstGrapheme', () => {
  it('returns empty for blank input', () => {
    expect(firstGrapheme('')).toBe('');
    expect(firstGrapheme('   ')).toBe('');
  });

  it('returns a single emoji grapheme (not split code units)', () => {
    expect(firstGrapheme('🍔🍕')).toBe('🍔');
    expect(firstGrapheme('  🏦  ')).toBe('🏦');
  });

  it('returns the first character of plain text', () => {
    expect(firstGrapheme('ABC')).toBe('A');
    expect(firstGrapheme(' rupee ')).toBe('r');
  });
});
