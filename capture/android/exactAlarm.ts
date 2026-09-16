import Constants from 'expo-constants';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

import { resolveAndroidPackageName } from './androidPackage';

function androidPackageName(): string {
  return resolveAndroidPackageName(
    Constants.expoConfig?.android?.package,
    __DEV__,
  );
}

/**
 * Android 12+ exact alarms so daily/oneshot card reminders fire at the saved
 * clock instead of waiting for the next time the user opens the app.
 * No-ops below API 31. Denial still leaves inexact alarms.
 */
export async function requestExactAlarmPermission(): Promise<void> {
  if (Platform.OS !== 'android') return;
  if (typeof Platform.Version === 'number' && Platform.Version < 31) return;
  const pkg = androidPackageName();
  try {
    await IntentLauncher.startActivityAsync(
      IntentLauncher.ActivityAction.REQUEST_SCHEDULE_EXACT_ALARM,
      { data: `package:${pkg}` },
    );
  } catch {
    // Inexact reminders still schedule.
  }
}
