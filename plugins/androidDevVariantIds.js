/**
 * Android application ids for the debug vs release install pair.
 * Pure constants — Metro/JS and the Expo config plugin must share this file.
 * Do not put expo/config-plugins requires here.
 */
const RELEASE_APPLICATION_ID = 'com.expensemanager.app';
const DEV_APPLICATION_ID_SUFFIX = '.dev';
const DEV_APPLICATION_ID = `${RELEASE_APPLICATION_ID}${DEV_APPLICATION_ID_SUFFIX}`;
const DEV_LAUNCHER_NAME = 'WM$G - Dev';

module.exports = {
  RELEASE_APPLICATION_ID,
  DEV_APPLICATION_ID_SUFFIX,
  DEV_APPLICATION_ID,
  DEV_LAUNCHER_NAME,
};
