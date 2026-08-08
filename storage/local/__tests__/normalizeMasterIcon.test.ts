import { normalizeMasterIcon } from '../normalizeMasterIcon';

describe('normalizeMasterIcon (storage write boundary)', () => {
  it('keeps a single emoji grapheme', () => {
    expect(normalizeMasterIcon('🍔🍕')).toBe('🍔');
    expect(normalizeMasterIcon('  🏦  ')).toBe('🏦');
  });

  it('maps legacy Ionicons keys and blanks to null/emoji via domain', () => {
    expect(normalizeMasterIcon('restaurant-outline')).toBe('🍔');
    expect(normalizeMasterIcon('')).toBeNull();
    expect(normalizeMasterIcon(null)).toBeNull();
    expect(normalizeMasterIcon(undefined)).toBeNull();
  });
});
