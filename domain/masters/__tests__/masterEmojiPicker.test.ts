import {
  bumpMasterEmojiPicker,
  MASTER_EMOJI_PICKER_CAP,
  MASTER_EMOJI_PICKER_DEFAULTS,
  resolveMasterEmojiPicker,
} from '../masterEmojiPicker';

describe('domain/masters masterEmojiPicker', () => {
  it('ships exactly CAP default presets', () => {
    expect(MASTER_EMOJI_PICKER_DEFAULTS).toHaveLength(MASTER_EMOJI_PICKER_CAP);
    expect(MASTER_EMOJI_PICKER_CAP).toBe(28);
  });

  it('resolve fills from defaults when stored is empty', () => {
    const list = resolveMasterEmojiPicker(null);
    expect(list).toHaveLength(MASTER_EMOJI_PICKER_CAP);
    expect(list[0]).toBe(MASTER_EMOJI_PICKER_DEFAULTS[0]);
    expect(list).toEqual([...MASTER_EMOJI_PICKER_DEFAULTS]);
  });

  it('resolve puts stored MRU first and fills remaining from defaults', () => {
    const list = resolveMasterEmojiPicker(['🏦', '💳']);
    expect(list).toHaveLength(MASTER_EMOJI_PICKER_CAP);
    expect(list[0]).toBe('🏦');
    expect(list[1]).toBe('💳');
    // Defaults that were not in stored still appear later, without dupes.
    expect(list.filter((e) => e === '🏦')).toHaveLength(1);
    expect(list).toContain('🍔');
  });

  it('resolve normalizes and dedupes stored values', () => {
    const list = resolveMasterEmojiPicker(['  🏦🏦  ', '🏦', 'card-outline']);
    expect(list[0]).toBe('🏦');
    // card-outline → 💳
    expect(list[1]).toBe('💳');
    expect(list.filter((e) => e === '🏦')).toHaveLength(1);
  });

  it('bump moves used emoji to the front', () => {
    const base = resolveMasterEmojiPicker(null);
    const next = bumpMasterEmojiPicker(base, '🏦');
    expect(next[0]).toBe('🏦');
    expect(next).toHaveLength(MASTER_EMOJI_PICKER_CAP);
    expect(next.filter((e) => e === '🏦')).toHaveLength(1);
  });

  it('bump inserts a new emoji and drops the last slot', () => {
    const base = resolveMasterEmojiPicker(null);
    const lastBefore = base[base.length - 1];
    const next = bumpMasterEmojiPicker(base, '🎯');
    expect(next[0]).toBe('🎯');
    expect(next).toHaveLength(MASTER_EMOJI_PICKER_CAP);
    expect(next).not.toContain(lastBefore);
    // Original first default shifts but still present if not last.
    expect(next).toContain(base[0]);
  });

  it('bump ignores empty / invalid used (no reorder)', () => {
    const base = resolveMasterEmojiPicker(null);
    expect(bumpMasterEmojiPicker(base, null)).toEqual(base);
    expect(bumpMasterEmojiPicker(base, '')).toEqual(base);
    expect(bumpMasterEmojiPicker(base, '   ')).toEqual(base);
  });

  it('bump ignores letter/number monograms (not in the 30)', () => {
    const base = resolveMasterEmojiPicker(null);
    expect(bumpMasterEmojiPicker(base, 'A')).toEqual(base);
    expect(bumpMasterEmojiPicker(base, '7')).toEqual(base);
    expect(bumpMasterEmojiPicker(base, 's')).toEqual(base);
    expect(base).not.toContain('A');
    expect(base).not.toContain('7');
  });

  it('resolve strips monograms from stored MRU and refills defaults', () => {
    const list = resolveMasterEmojiPicker(['A', '🏦', '7']);
    expect(list[0]).toBe('🏦');
    expect(list).not.toContain('A');
    expect(list).not.toContain('7');
    expect(list).toHaveLength(MASTER_EMOJI_PICKER_CAP);
  });

  it('repeated commits keep most recent first', () => {
    let list = resolveMasterEmojiPicker(null);
    list = bumpMasterEmojiPicker(list, '🏦');
    list = bumpMasterEmojiPicker(list, '💳');
    list = bumpMasterEmojiPicker(list, '🏦');
    expect(list.slice(0, 3)).toEqual(['🏦', '💳', list[2]]);
    expect(list[0]).toBe('🏦');
    expect(list[1]).toBe('💳');
  });
});
