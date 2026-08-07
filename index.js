/**
 * App entry — register SMS headless task before Expo Router so Android can
 * process bank SMS while the UI is backgrounded (live notifications).
 */
import { AppRegistry, Platform } from 'react-native';

if (Platform.OS === 'android') {
  // Single require: task name + runner share one module load.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const smsLiveHeadless = require('./capture/android/smsLiveHeadless');
  AppRegistry.registerHeadlessTask(
    smsLiveHeadless.SMS_LIVE_HEADLESS_TASK,
    () => smsLiveHeadless.default,
  );
}

import 'expo-router/entry';
