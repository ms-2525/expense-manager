import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

import { resolveAndroidPackageName } from './androidPackage';

/**
 * Soft ack — Android does not expose PowerManager.isIgnoringBatteryOptimizations
 * without a custom native module. After the user completes the system dialog /
 * battery screen we mark reviewed so the header warning can clear.
 */
export const SMS_BATTERY_REVIEWED_KEY = 'em:sms_battery_unrestricted_reviewed';

function androidPackageName(): string {
  return resolveAndroidPackageName(
    Constants.expoConfig?.android?.package,
    __DEV__,
  );
}

export async function checkBatteryUnrestrictedReviewed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const raw = await AsyncStorage.getItem(SMS_BATTERY_REVIEWED_KEY);
  return raw === '1';
}

async function markBatteryReviewed(): Promise<void> {
  await AsyncStorage.setItem(SMS_BATTERY_REVIEWED_KEY, '1');
}

/** System “Allow unrestricted battery?” style dialog when possible. */
export async function requestBatteryUnrestricted(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const pkg = androidPackageName();
  try {
    await IntentLauncher.startActivityAsync(
      IntentLauncher.ActivityAction.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
      { data: `package:${pkg}` },
    );
  } catch {
    await openAppBatterySettings();
  }
  await markBatteryReviewed();
}

/** App info / battery screen — user sets Unrestricted manually. */
export async function openAppBatterySettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const pkg = androidPackageName();
  try {
    await IntentLauncher.startActivityAsync(
      IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
      { data: `package:${pkg}` },
    );
  } catch {
    await Linking.openSettings();
  }
  await markBatteryReviewed();
}
