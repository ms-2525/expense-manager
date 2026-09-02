/**
 * Shared Android tray presentation for local notifications (SMS live + card reminders).
 * Icon/color meta-data come from app.json + withAndroidSmsPermissions
 * (small silhouette + large app mark in the APK). This module only covers the
 * JS-side handler + accent used in schedule payloads — it cannot change tray icons.
 */

import * as Notifications from 'expo-notifications';

/**
 * Android status-bar / shade accent for local notifications.
 * Must stay aligned with app.json expo-notifications `color` and
 * plugins/withAndroidSmsPermissions `notificationColor`.
 */
export const ANDROID_TRAY_NOTIFICATION_COLOR = '#00B4FF';

let handlerInstalled = false;

/**
 * Ensure foreground notifications still show as banner/list alerts.
 * Idempotent — both SMS and card reminder modules call this before scheduling.
 */
export function ensureAndroidTrayNotificationPresentation(): void {
  if (handlerInstalled) return;
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });
}

/** Test helper — allow re-install assertions. */
export function __resetAndroidTrayNotificationPresentationForTests(): void {
  handlerInstalled = false;
}
