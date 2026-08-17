import {
  loadScreenOrientation,
  lockLandscape,
  lockPortrait,
  lockScreenOrientation,
  ORIENTATION_LOCK,
} from '../screenOrientation';

describe('loadScreenOrientation', () => {
  it('returns the native module when ExpoScreenOrientation is in the binary', () => {
    const native = { lockAsync: jest.fn(async () => undefined) };
    expect(loadScreenOrientation(() => native)).toBe(native);
  });

  it('returns null when the native module is missing', () => {
    expect(loadScreenOrientation(() => null)).toBeNull();
  });

  it('returns null when lockAsync is missing', () => {
    expect(loadScreenOrientation(() => ({}))).toBeNull();
  });
});

describe('lockScreenOrientation', () => {
  it('locks landscape and reports success', async () => {
    const lockAsync = jest.fn(async () => undefined);
    await expect(lockLandscape(() => ({ lockAsync }))).resolves.toBe(true);
    expect(lockAsync).toHaveBeenCalledWith(ORIENTATION_LOCK.LANDSCAPE);
  });

  it('locks portrait and reports success', async () => {
    const lockAsync = jest.fn(async () => undefined);
    await expect(lockPortrait(() => ({ lockAsync }))).resolves.toBe(true);
    expect(lockAsync).toHaveBeenCalledWith(ORIENTATION_LOCK.PORTRAIT_UP);
  });

  it('returns false when the native module is missing', async () => {
    await expect(lockScreenOrientation(5, () => null)).resolves.toBe(false);
  });

  it('returns false when lockAsync rejects', async () => {
    const lockAsync = jest.fn(async () => {
      throw new Error('lock failed');
    });
    await expect(lockLandscape(() => ({ lockAsync }))).resolves.toBe(false);
  });
});
