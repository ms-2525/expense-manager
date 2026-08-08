import {
  LEGACY_IONICON_TO_EMOJI,
  normalizeMasterEmoji,
  resolveMasterEmoji,
} from '../masterEmoji';

describe('domain/masters masterEmoji', () => {
  it('normalizes to a single grapheme', () => {
    expect(normalizeMasterEmoji('🍔🍕')).toBe('🍔');
    expect(normalizeMasterEmoji('  🏦  ')).toBe('🏦');
    expect(normalizeMasterEmoji('')).toBeNull();
    expect(normalizeMasterEmoji(null)).toBeNull();
  });

  it('maps legacy Ionicons keys to emoji', () => {
    expect(normalizeMasterEmoji('restaurant-outline')).toBe('🍔');
    expect(resolveMasterEmoji('car-outline')).toBe('🚗');
    expect(LEGACY_IONICON_TO_EMOJI['card-outline']).toBe('💳');
  });

  it('resolveMasterEmoji is the same function as normalize (DRY)', () => {
    expect(resolveMasterEmoji).toBe(normalizeMasterEmoji);
  });

  it('returns null for unknown Ionicons keys', () => {
    expect(normalizeMasterEmoji('not-a-real-icon')).toBeNull();
    expect(resolveMasterEmoji('foo-bar-baz')).toBeNull();
  });
});
