import { Platform } from 'react-native';

import type { CapturedSmsMessage, SmsCaptureSubscription } from './smsTypes';

export type {
  CapturedSmsMessage,
  SmsCaptureSubscription,
} from './smsTypes';
export { isSmsFeatureAvailable } from './platform';

export async function checkSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const mod = await import('./android/smsPermissions');
  return mod.checkSmsReadPermission();
}

export async function recheckSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const mod = await import('./android/smsPermissions');
  return mod.recheckSmsReadPermission();
}

export async function requestSmsReadPermission(): Promise<
  import('./android/smsPermissions').SmsPermissionResult
> {
  if (Platform.OS !== 'android') return 'denied';
  const mod = await import('./android/smsPermissions');
  return mod.requestSmsReadPermission();
}

export function openSmsSystemSettings(): void {
  if (Platform.OS !== 'android') return;
  void import('./android/smsPermissions').then((mod) =>
    mod.openSmsSystemSettings(),
  );
}

export function subscribeToIncomingSms(
  onMessage: (message: CapturedSmsMessage) => void,
): SmsCaptureSubscription {
  if (Platform.OS !== 'android') {
    return { remove: () => {} };
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('./android/smsListener') as typeof import('./android/smsListener');
  return mod.subscribeToIncomingSms(onMessage);
}

export async function readDeviceSmsInbox(
  options?: import('./android/smsInbox').ReadDeviceSmsOptions,
): Promise<CapturedSmsMessage[]> {
  if (Platform.OS !== 'android') return [];
  const mod = await import('./android/smsInbox');
  return mod.readDeviceSmsInbox(options);
}
