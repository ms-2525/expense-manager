import {
  checkBatteryUnrestrictedReviewed,
  checkNotificationPermission,
  checkSmsReadPermission,
  openAppBatterySettings,
  openSmsSystemSettings,
  recheckSmsReadPermission,
  requestBatteryUnrestricted,
  requestNotificationPermission,
} from '@/capture';

export type SmsOsPermissionKey = 'sms' | 'notifications' | 'battery';

export type SmsOsPermissionRow = {
  key: SmsOsPermissionKey;
  label: string;
  granted: boolean;
};

export type SmsOsPermissionsSnapshot = {
  rows: SmsOsPermissionRow[];
  allGranted: boolean;
};

export async function loadSmsOsPermissions(): Promise<SmsOsPermissionsSnapshot> {
  const [sms, notifications, battery] = await Promise.all([
    checkSmsReadPermission(),
    checkNotificationPermission(),
    checkBatteryUnrestrictedReviewed(),
  ]);
  const rows: SmsOsPermissionRow[] = [
    { key: 'sms', label: 'SMS read', granted: sms },
    { key: 'notifications', label: 'Notifications', granted: notifications },
    {
      key: 'battery',
      label: 'Battery unrestricted',
      granted: battery,
    },
  ];
  return {
    rows,
    allGranted: rows.every((row) => row.granted),
  };
}

/** Request any missing OS allowances; battery opens the system dialog/screen. */
export async function grantMissingSmsOsPermissions(
  snapshot: SmsOsPermissionsSnapshot,
): Promise<SmsOsPermissionsSnapshot> {
  const byKey = Object.fromEntries(
    snapshot.rows.map((row) => [row.key, row.granted]),
  ) as Record<SmsOsPermissionKey, boolean>;

  if (!byKey.sms) {
    await recheckSmsReadPermission();
  }
  if (!byKey.notifications) {
    await requestNotificationPermission();
  }
  if (!byKey.battery) {
    await requestBatteryUnrestricted();
  }
  return loadSmsOsPermissions();
}

export async function openSmsOsPermissionSettings(
  snapshot: SmsOsPermissionsSnapshot,
): Promise<void> {
  const batteryMissing = snapshot.rows.some(
    (row) => row.key === 'battery' && !row.granted,
  );
  if (batteryMissing) {
    await openAppBatterySettings();
    return;
  }
  await openSmsSystemSettings();
}
