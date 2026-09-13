/**
 * Contract: Android tray icons stay wired (small silhouette + large app mark).
 *
 * These are native APK resources written by withAndroidSmsPermissions on prebuild.
 * Dropping large-icon meta/drawables is a known regression class (OEM shows
 * stale Expo launcher mark). Keep this test green after any plugin/app.json edit.
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('Android tray icon contract', () => {
  it('app.json wires small + large icons and accent for the SMS plugin', () => {
    const appJson = JSON.parse(read('app.json')) as {
      expo: { plugins: unknown[] };
    };
    const smsPlugin = appJson.expo.plugins.find(
      (p) =>
        Array.isArray(p) &&
        p[0] === './plugins/withAndroidSmsPermissions.js',
    ) as [string, Record<string, string>] | undefined;

    expect(smsPlugin).toBeDefined();
    const props = smsPlugin![1];
    expect(props.notificationIcon).toBe(
      './assets/images/notification-icon.png',
    );
    expect(props.largeNotificationIcon).toBe('./assets/images/icon.png');
    expect(props.notificationColor).toBe('#00B4FF');
  });

  it('expo-notifications plugin still sets small icon + color', () => {
    const appJson = JSON.parse(read('app.json')) as {
      expo: { plugins: unknown[] };
    };
    const notifPlugin = appJson.expo.plugins.find(
      (p) => Array.isArray(p) && p[0] === 'expo-notifications',
    ) as [string, Record<string, string>] | undefined;

    expect(notifPlugin).toBeDefined();
    expect(notifPlugin![1].icon).toBe('./assets/images/notification-icon.png');
    expect(notifPlugin![1].color).toBe('#00B4FF');
  });

  it('withAndroidSmsPermissions writes small + large drawable meta-data', () => {
    const plugin = read('plugins/withAndroidSmsPermissions.js');
    expect(plugin).toContain("NOTIFICATION_ICON = 'notification_icon'");
    expect(plugin).toContain(
      "NOTIFICATION_LARGE_ICON = 'notification_large_icon'",
    );
    expect(plugin).toContain(
      'expo.modules.notifications.default_notification_icon',
    );
    expect(plugin).toContain(
      'expo.modules.notifications.large_notification_icon',
    );
    expect(plugin).toContain('largeNotificationIcon');
    // Small = 24dp silhouette; large = 64dp full-colour app mark.
    expect(plugin).toMatch(/baselineDp,\s*\n?\s*24|,\s*24,\s*'/);
    expect(plugin).toContain('64');
    expect(plugin).toContain("'1.8.0'");
    expect(plugin).toContain('FOREGROUND_SERVICE_SHORT_SERVICE');
    expect(plugin).toContain("android:foregroundServiceType': 'shortService'");
  });

  it('generate + verify scripts require both drawables', () => {
    const generate = read('scripts/generate-notification-icon.js');
    const verify = read('scripts/verify-android-sms.js');
    expect(generate).toContain('notification_large_icon');
    expect(generate).toContain('assets/images/icon.png');
    expect(verify).toContain(
      'expo.modules.notifications.large_notification_icon',
    );
    expect(verify).toContain('notification_large_icon.png');
    expect(verify).toMatch(/rebuild \+ reinstall/i);
    expect(verify).toContain('applicationIdSuffix');
    expect(verify).toContain('${RELEASE_APPLICATION_ID}.sms');
    expect(verify).toContain('WAKE_LOCK');
    expect(read('plugins/smsLiveNativeSources.js')).toContain(
      'applySmsLiveProguard',
    );
  });

  it('source icon assets exist (white silhouette + full-colour mark)', () => {
    expect(
      fs.existsSync(path.join(ROOT, 'assets/images/notification-icon.png')),
    ).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'assets/images/icon.png'))).toBe(
      true,
    );
  });
});
