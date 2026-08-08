import AsyncStorage from '@react-native-async-storage/async-storage';

import { MASTER_EMOJI_PICKER_DEFAULTS } from '@/domain/masters/masterEmojiPicker';

import {
  clearMasterEmojiPicker,
  getMasterEmojiPickerSnapshot,
  loadMasterEmojiPicker,
  MASTER_EMOJI_PICKER_STORAGE_KEY,
  recordMasterEmojiUsed,
} from '../masterEmojiPicker';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('storage/prefs masterEmojiPicker', () => {
  beforeEach(async () => {
    await clearMasterEmojiPicker();
    await AsyncStorage.clear();
  });

  it('load returns defaults when nothing stored', async () => {
    const list = await loadMasterEmojiPicker();
    expect(list).toEqual([...MASTER_EMOJI_PICKER_DEFAULTS]);
    expect(getMasterEmojiPickerSnapshot()).toEqual(list);
  });

  it('record bumps emoji after real commit and persists', async () => {
    await loadMasterEmojiPicker();
    await recordMasterEmojiUsed('🏦');
    const list = getMasterEmojiPickerSnapshot();
    expect(list[0]).toBe('🏦');
    expect(list).toHaveLength(28);

    const raw = await AsyncStorage.getItem(MASTER_EMOJI_PICKER_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!)[0]).toBe('🏦');
  });

  it('record no-ops for empty icon (does not reorder)', async () => {
    await loadMasterEmojiPicker();
    const before = getMasterEmojiPickerSnapshot();
    await recordMasterEmojiUsed(null);
    await recordMasterEmojiUsed('');
    expect(getMasterEmojiPickerSnapshot()).toEqual(before);
    expect(await AsyncStorage.getItem(MASTER_EMOJI_PICKER_STORAGE_KEY)).toBeNull();
  });

  it('load restores persisted MRU from disk', async () => {
    await AsyncStorage.setItem(
      MASTER_EMOJI_PICKER_STORAGE_KEY,
      JSON.stringify(['💳', '🏦']),
    );
    const list = await loadMasterEmojiPicker();
    expect(list[0]).toBe('💳');
    expect(list[1]).toBe('🏦');
    expect(list).toHaveLength(28);
  });

  it('record stacks most recent first', async () => {
    await recordMasterEmojiUsed('🏦');
    await recordMasterEmojiUsed('💳');
    await recordMasterEmojiUsed('🏦');
    const list = getMasterEmojiPickerSnapshot();
    expect(list[0]).toBe('🏦');
    expect(list[1]).toBe('💳');
  });

  it('record never throws when AsyncStorage fails', async () => {
    const spy = jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'));
    await expect(recordMasterEmojiUsed('🏦')).resolves.toBeUndefined();
    spy.mockRestore();
  });

  it('getSnapshot is referentially stable when list is unchanged', async () => {
    const a = getMasterEmojiPickerSnapshot();
    const b = getMasterEmojiPickerSnapshot();
    expect(a).toBe(b);
    await loadMasterEmojiPicker();
    const c = getMasterEmojiPickerSnapshot();
    // Still defaults → same stable instance (no useSyncExternalStore loop).
    expect(c).toBe(a);
  });
});
