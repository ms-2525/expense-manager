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
 * App info screen. Resolves only when that screen closes.
 * Do not fall back to `Linking.openSettings` — that promise resolves when
 * the screen opens, so a permissions dialog would be shown again too early
 * and the next Back would only flash it.
 */
export async function openApplicationDetailsSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const pkg = androidPackageName();
  await IntentLauncher.startActivityAsync(
    IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
    { data: `package:${pkg}` },
  );
}
