import {
  clearSettingsScreenCache,
  defaultSettingsScreenSnapshot,
  readSettingsScreenCache,
  warmSettingsScreenCache,
  writeSettingsScreenCache,
} from '../settingsScreenSnapshot';

afterEach(() => {
  clearSettingsScreenCache();
});

describe('settingsScreenSnapshot cache', () => {
  it('starts empty so Settings cannot paint a cold default snapshot as truth', () => {
    expect(readSettingsScreenCache()).toBeNull();
  });

  it('round-trips write/read', () => {
    const snap = defaultSettingsScreenSnapshot();
    writeSettingsScreenCache(snap);
    expect(readSettingsScreenCache()).toBe(snap);
  });

  it('warmSettingsScreenCache is a no-op when a snapshot is already cached', async () => {
    const snap = defaultSettingsScreenSnapshot();
    writeSettingsScreenCache(snap);
    await warmSettingsScreenCache('user-1');
    expect(readSettingsScreenCache()).toBe(snap);
  });
});
