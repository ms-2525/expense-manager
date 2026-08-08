import { normalizeOptionalText } from '../normalizeOptionalText';

describe('normalizeOptionalText', () => {
  it('trims and keeps non-empty text', () => {
    expect(normalizeOptionalText('  hello  ')).toBe('hello');
    expect(normalizeOptionalText('🍔')).toBe('🍔');
  });

  it('maps empty / whitespace / nullish to null', () => {
    expect(normalizeOptionalText('')).toBeNull();
    expect(normalizeOptionalText('   ')).toBeNull();
    expect(normalizeOptionalText(null)).toBeNull();
    expect(normalizeOptionalText(undefined)).toBeNull();
  });
});
