/**
 * Debug APK uses `{release}.dev` (`plugins/androidDevVariantIds.js`).
 * `expoConfig.android.package` stays the release id so SMS Kotlin namespace
 * does not move — append the debug suffix only while Metro/`__DEV__` is on.
 */

// Shared with the Expo config plugin — do not require withAndroidDevVariant.js
// (that file loads expo/config-plugins).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  RELEASE_APPLICATION_ID,
  DEV_APPLICATION_ID_SUFFIX,
} = require('../../plugins/androidDevVariantIds.js') as {
  RELEASE_APPLICATION_ID: string;
  DEV_APPLICATION_ID_SUFFIX: string;
};

export function resolveAndroidPackageName(
  configured: string | null | undefined,
  isDev: boolean,
): string {
  const pkg = configured ?? RELEASE_APPLICATION_ID;
  if (isDev && !pkg.endsWith(DEV_APPLICATION_ID_SUFFIX)) {
    return `${pkg}${DEV_APPLICATION_ID_SUFFIX}`;
  }
  return pkg;
}
