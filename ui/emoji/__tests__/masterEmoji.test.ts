import {
  LEGACY_IONICON_TO_EMOJI,
  MASTER_EMOJI_PICKER_DEFAULTS,
  normalizeMasterEmoji,
  resolveMasterEmoji,
} from '../masterEmoji';

/**
 * UI re-exports domain normalize + default presets.
 * Live MRU order: storage/prefs + useMasterEmojiPicker.
 * Full picker MRU cases: domain/masters/__tests__/masterEmojiPicker.test.ts.
 */
describe('ui/emoji masterEmoji', () => {
  it('re-exports 28 default presets', () => {
    expect(MASTER_EMOJI_PICKER_DEFAULTS).toHaveLength(28);
  });

  it('re-exports domain normalize (same function identity)', () => {
    expect(resolveMasterEmoji).toBe(normalizeMasterEmoji);
    expect(normalizeMasterEmoji('🍔🍕')).toBe('🍔');
    expect(LEGACY_IONICON_TO_EMOJI['card-outline']).toBe('💳');
  });
});
