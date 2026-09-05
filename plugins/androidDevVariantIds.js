/**
 * Android application ids for the debug vs release install pair.
 * Pure constants — Metro/JS and the Expo config plugin must share this file.
 * Do not put expo/config-plugins requires here.
 */
const RELEASE_APPLICATION_ID = 'com.wmsgmanager.app';
const DEV_APPLICATION_ID_SUFFIX = '.dev';
const DEV_APPLICATION_ID = `${RELEASE_APPLICATION_ID}${DEV_APPLICATION_ID_SUFFIX}`;
const DEV_LAUNCHER_NAME = 'WM$G - Dev';

/**
 * Expo `android.package` must copy this file. Fail at prebuild if they drift
 * (SMS Kotlin namespace vs applicationId would split).
 */
function assertConfiguredReleasePackage(configured) {
  if (configured == null || configured === '') return;
  if (configured !== RELEASE_APPLICATION_ID) {
    throw new Error(
      `android.package (${configured}) must equal RELEASE_APPLICATION_ID (${RELEASE_APPLICATION_ID}) in plugins/androidDevVariantIds.js`,
    );
  }
}

module.exports = {
  RELEASE_APPLICATION_ID,
  DEV_APPLICATION_ID_SUFFIX,
  DEV_APPLICATION_ID,
  DEV_LAUNCHER_NAME,
  assertConfiguredReleasePackage,
};
