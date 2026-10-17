import { Linking, Platform } from 'react-native';

import { openApplicationDetailsSettings } from '../appDetailsSettings';

jest.mock('expo-intent-launcher', () => ({
  startActivityAsync: jest.fn(),
  ActivityAction: {
    APPLICATION_DETAILS_SETTINGS:
      'android.settings.APPLICATION_DETAILS_SETTINGS',
  },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: { android: { package: 'com.wmsgmanager.app' } },
  },
}));

const launcher = jest.requireMock('expo-intent-launcher') as {
  startActivityAsync: jest.Mock;
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ids = require('../../../plugins/androidDevVariantIds.js') as {
  DEV_APPLICATION_ID: string;
};

describe('openApplicationDetailsSettings', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    launcher.startActivityAsync.mockReset();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => originalOs,
    });
  });

  it('resolves only after the system screen closes', async () => {
    let release!: (value: { resultCode: number }) => void;
    launcher.startActivityAsync.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );

    let settled = false;
    const pending = openApplicationDetailsSettings().then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    expect(launcher.startActivityAsync).toHaveBeenCalledWith(
      'android.settings.APPLICATION_DETAILS_SETTINGS',
      { data: `package:${ids.DEV_APPLICATION_ID}` },
    );

    release({ resultCode: 0 });
    await pending;
    expect(settled).toBe(true);
  });

  it('does not treat Linking.openSettings as the screen having closed', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings');
    launcher.startActivityAsync.mockRejectedValueOnce(new Error('no activity'));

    await expect(openApplicationDetailsSettings()).rejects.toThrow('no activity');
    expect(openSettings).not.toHaveBeenCalled();
    openSettings.mockRestore();
  });
});
