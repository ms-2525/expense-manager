import { Platform } from 'react-native';

import type { CapturedSmsMessage, SmsCaptureSubscription } from './smsTypes';

export type {
  CapturedSmsMessage,
  SmsCaptureSubscription,
} from './smsTypes';
export { isSmsFeatureAvailable } from './platform';

function smsPermissions(): typeof import('./android/smsPermissions') {
  // Sync require — dynamic import delayed the system permission dialog on first ask.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./android/smsPermissions') as typeof import('./android/smsPermissions');
}

export async function checkSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return smsPermissions().checkSmsReadPermission();
}

export async function recheckSmsReadPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return smsPermissions().recheckSmsReadPermission();
}

export async function requestSmsReadPermission(): Promise<
  import('./android/smsPermissions').SmsPermissionResult
> {
  if (Platform.OS !== 'android') return 'denied';
  return smsPermissions().requestSmsReadPermission();
}

export function openSmsSystemSettings(): void {
  if (Platform.OS !== 'android') return;
  smsPermissions().openSmsSystemSettings();
}

export async function checkNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const mod = await import('./android/notificationPermission');
  return mod.checkNotificationPermission();
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const mod = await import('./android/notificationPermission');
  return mod.requestNotificationPermission();
}

export async function requestExactAlarmPermission(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const mod = await import('./android/exactAlarm');
  await mod.requestExactAlarmPermission();
}

export async function checkBatteryUnrestrictedReviewed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const mod = await import('./android/batteryOptimization');
  return mod.checkBatteryUnrestrictedReviewed();
}

export async function requestBatteryUnrestricted(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const mod = await import('./android/batteryOptimization');
  await mod.requestBatteryUnrestricted();
}

export async function openAppBatterySettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const mod = await import('./android/batteryOptimization');
  await mod.openAppBatterySettings();
}

export {
  buildSmsLiveNativeConfig,
  writeSmsLiveNativeConfig,
  syncSmsLiveNativeGate,
  SMS_LIVE_NATIVE_CONFIG_FILENAME,
  type SmsLiveNativeConfig,
} from './android/smsLiveNativeConfig';

export function startSmsJsLivenessHeartbeat(): void {
  if (Platform.OS !== 'android') return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('./android/smsJsLiveness') as typeof import('./android/smsJsLiveness');
  mod.startSmsJsLivenessHeartbeat();
}

export async function stopSmsJsLivenessHeartbeat(): Promise<void> {
  if (Platform.OS !== 'android') return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('./android/smsJsLiveness') as typeof import('./android/smsJsLiveness');
  await mod.stopSmsJsLivenessHeartbeat();
}

export function subscribeToIncomingSms(
  onMessage: (message: CapturedSmsMessage) => void,
): SmsCaptureSubscription {
  if (Platform.OS !== 'android') {
    return { remove: () => {} };
  }
  // Force-init native BroadcastReceiver — JS package only uses DeviceEventEmitter;
  // New Arch may lazy-load and never register the receiver otherwise.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { NativeModules } = require('react-native') as typeof import('react-native');
  void NativeModules.SmsListenerPackage;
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
