import { resolveAndroidPackageName } from '../androidPackage';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ids = require('../../../plugins/androidDevVariantIds.js') as {
  RELEASE_APPLICATION_ID: string;
  DEV_APPLICATION_ID: string;
  DEV_APPLICATION_ID_SUFFIX: string;
};

describe('resolveAndroidPackageName', () => {
  it('uses the .dev id in the Expo debug client', () => {
    expect(resolveAndroidPackageName(ids.RELEASE_APPLICATION_ID, true)).toBe(
      ids.DEV_APPLICATION_ID,
    );
  });

  it('keeps the release id in a production APK', () => {
    expect(resolveAndroidPackageName(ids.RELEASE_APPLICATION_ID, false)).toBe(
      ids.RELEASE_APPLICATION_ID,
    );
  });

  it('does not double-suffix if expoConfig already has .dev', () => {
    expect(resolveAndroidPackageName(ids.DEV_APPLICATION_ID, true)).toBe(
      ids.DEV_APPLICATION_ID,
    );
  });
});
