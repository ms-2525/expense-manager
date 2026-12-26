/**
 * Remove the Android overscroll edge glow (blue line at the screen edge when a
 * scroll list hits its end). Theme edge-effect colour is made transparent so
 * every ScrollView/FlatList/SectionList is consistent.
 *
 * Survives `expo prebuild` via withAndroidStyles. Needs a native rebuild +
 * reinstall to take effect on the phone.
 */
const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidStyles,
} = require('expo/config-plugins');

const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles;

function withAndroidNoEdgeEffect(config) {
  return withAndroidStyles(config, (config) => {
    config.modResults = assignStylesValue(config.modResults, {
      add: true,
      parent: getAppThemeGroup(),
      name: 'android:colorEdgeEffect',
      value: '@android:color/transparent',
    });
    return config;
  });
}

module.exports = createRunOncePlugin(
  withAndroidNoEdgeEffect,
  'withAndroidNoEdgeEffect',
  '1.0.0',
);
