import {
  resolveAccountEmoji,
  resolveAccountNamePreviewEmoji,
} from '../EmojiIcon';

describe('resolveAccountEmoji', () => {
  it('uses the stored icon when set', () => {
    expect(resolveAccountEmoji('🎯', 'Bank')).toBe('🎯');
  });

  it('falls back to the type default on lists when icon is empty', () => {
    expect(resolveAccountEmoji(null, 'Bank')).toBe('🏦');
    expect(resolveAccountEmoji('', 'Credit card')).toBe('💳');
  });
});

describe('resolveAccountNamePreviewEmoji', () => {
  it('shows the stored icon on the account / bill tracker name field', () => {
    expect(resolveAccountNamePreviewEmoji('🎯')).toBe('🎯');
  });

  it('shows nothing when the Icon field is empty (no type default)', () => {
    expect(resolveAccountNamePreviewEmoji(null)).toBeNull();
    expect(resolveAccountNamePreviewEmoji('')).toBeNull();
    expect(resolveAccountNamePreviewEmoji('   ')).toBeNull();
  });
});
