import { PermissionsAndroid, Platform } from 'react-native';

import { openApplicationDetailsSettings } from './appDetailsSettings';

export type SmsPermissionResult = 'granted' | 'denied' | 'never_ask_again';

const READ_SMS = PermissionsAndroid.PERMISSIONS.READ_SMS;
const RECEIVE_SMS = PermissionsAndroid.PERMISSIONS.RECEIVE_SMS;

/** One native permission flow at a time — concurrent requestMultiple can crash Android. */
let requestInFlight: Promise<SmsPermissionResult> | null = null;

async function isReadSmsGranted(): Promise<boolean> {
  try {
    return await PermissionsAndroid.check(READ_SMS);
  } catch {
    return false;
  }
}

function mapRequestResults(
  results: Record<string, string>,
): SmsPermissionResult {
  const read = results[READ_SMS];
  const receive = results[RECEIVE_SMS];

  if (read === PermissionsAndroid.RESULTS.GRANTED) {
    return 'granted';
  }
  if (
    read === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
    receive === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
  ) {
    return 'never_ask_again';
  }
  return 'denied';
}

async function requestSmsPermissionsInternal(): Promise<SmsPermissionResult> {
  if (requestInFlight) {
    return requestInFlight;
  }

  requestInFlight = (async () => {
    try {
      const results = await PermissionsAndroid.requestMultiple([
        READ_SMS,
        RECEIVE_SMS,
      ]);
      return mapRequestResults(results);
    } catch {
      return 'denied';
    } finally {
      requestInFlight = null;
    }
  })();

  return requestInFlight;
}

/** Safe to call often — check only, no system dialog. */
export async function checkSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return isReadSmsGranted();
}

/**
 * User tapped “Check again” — check first, then one guarded request if needed.
 * Android returns GRANTED without a dialog when permission was already granted
 * in system settings.
 */
export async function recheckSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (await isReadSmsGranted()) return true;

  const result = await requestSmsPermissionsInternal();
  if (result === 'granted') return true;

  return isReadSmsGranted();
}

export async function requestSmsReadPermission(): Promise<SmsPermissionResult> {
  if (Platform.OS !== 'android') return 'denied';
  return requestSmsPermissionsInternal();
}

/** Resolves when the system App info screen closes, not when it opens. */
export async function openSmsSystemSettings(): Promise<void> {
  await openApplicationDetailsSettings();
}
