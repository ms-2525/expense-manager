const fs = require('fs');
const path = require('path');

const {
  withAndroidManifest,
  withAndroidColors,
  withDangerousMod,
  AndroidConfig,
  createRunOncePlugin,
} = require('expo/config-plugins');
const { generateImageAsync } = require('@expo/image-utils');
const { writeSmsLiveNativeSources } = require('./smsLiveNativeSources');

const ANDROID_RES_PATH = 'android/app/src/main/res/';
const NOTIFICATION_ICON = 'notification_icon';
const NOTIFICATION_ICON_COLOR = 'notification_icon_color';
const META_DATA_FCM_NOTIFICATION_ICON =
  'com.google.firebase.messaging.default_notification_icon';
const META_DATA_LOCAL_NOTIFICATION_ICON =
  'expo.modules.notifications.default_notification_icon';
const META_DATA_FCM_NOTIFICATION_ICON_COLOR =
  'com.google.firebase.messaging.default_notification_color';
const META_DATA_LOCAL_NOTIFICATION_ICON_COLOR =
  'expo.modules.notifications.default_notification_color';

const DPI_VALUES = {
  mdpi: { folderName: 'mipmap-mdpi', scale: 1 },
  hdpi: { folderName: 'mipmap-hdpi', scale: 1.5 },
  xhdpi: { folderName: 'mipmap-xhdpi', scale: 2 },
  xxhdpi: { folderName: 'mipmap-xxhdpi', scale: 3 },
  xxxhdpi: { folderName: 'mipmap-xxxhdpi', scale: 4 },
};

const {
  addMetaDataItemToMainApplication,
  getMainApplicationOrThrow,
} = AndroidConfig.Manifest;
const { Colors } = AndroidConfig;

/**
 * SMS read + live listener + local notifications.
 * Writes notification icons + SmsLive native sources so they survive prebuild
 * (android/ is gitignored).
 */
function withAndroidSmsPermissions(config, props = {}) {
  const notificationColor = props.notificationColor ?? '#00B4FF';
  const notificationIcon =
    props.notificationIcon ?? './assets/images/notification-icon.png';
  const androidPackage =
    config.android?.package ?? 'com.expensemanager.app';

  config = withAndroidManifest(config, (config) => {
    // ensurePermissions mutates the manifest and returns a status map — do not assign it.
    AndroidConfig.Permissions.ensurePermissions(config.modResults, [
      'android.permission.READ_SMS',
      'android.permission.RECEIVE_SMS',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      'android.permission.WAKE_LOCK',
    ]);

    const mainApplication = getMainApplicationOrThrow(config.modResults);
    addMetaDataItemToMainApplication(
      mainApplication,
      META_DATA_FCM_NOTIFICATION_ICON,
      `@drawable/${NOTIFICATION_ICON}`,
      'resource',
    );
    addMetaDataItemToMainApplication(
      mainApplication,
      META_DATA_LOCAL_NOTIFICATION_ICON,
      `@drawable/${NOTIFICATION_ICON}`,
      'resource',
    );
    addMetaDataItemToMainApplication(
      mainApplication,
      META_DATA_FCM_NOTIFICATION_ICON_COLOR,
      `@color/${NOTIFICATION_ICON_COLOR}`,
      'resource',
    );
    addMetaDataItemToMainApplication(
      mainApplication,
      META_DATA_LOCAL_NOTIFICATION_ICON_COLOR,
      `@color/${NOTIFICATION_ICON_COLOR}`,
      'resource',
    );

    ensureSmsLiveComponents(mainApplication);

    return config;
  });

  config = withAndroidColors(config, (config) => {
    config.modResults = Colors.assignColorValue(config.modResults, {
      name: NOTIFICATION_ICON_COLOR,
      value: notificationColor,
    });
    return config;
  });

  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      await writeNotificationIconAsync(projectRoot, notificationIcon);
      writeSmsLiveNativeSources(projectRoot, androidPackage);
      return config;
    },
  ]);

  return config;
}

/** Manifest receiver + headless service for background live SMS alerts. */
function ensureSmsLiveComponents(mainApplication) {
  if (!mainApplication.receiver) {
    mainApplication.receiver = [];
  }
  if (!mainApplication.service) {
    mainApplication.service = [];
  }

  const hasReceiver = mainApplication.receiver.some(
    (r) => r.$?.['android:name'] === '.sms.SmsLiveReceiver',
  );
  if (!hasReceiver) {
    mainApplication.receiver.push({
      $: {
        'android:name': '.sms.SmsLiveReceiver',
        'android:exported': 'true',
        'android:permission': 'android.permission.BROADCAST_SMS',
      },
      'intent-filter': [
        {
          $: { 'android:priority': '999' },
          action: [
            { $: { 'android:name': 'android.provider.Telephony.SMS_RECEIVED' } },
          ],
        },
      ],
    });
  }

  const hasService = mainApplication.service.some(
    (s) => s.$?.['android:name'] === '.sms.SmsLiveTaskService',
  );
  if (!hasService) {
    mainApplication.service.push({
      $: {
        'android:name': '.sms.SmsLiveTaskService',
        'android:exported': 'false',
      },
    });
  }
}

async function writeNotificationIconAsync(projectRoot, iconPath) {
  const icon = path.resolve(projectRoot, iconPath);
  if (!fs.existsSync(icon)) {
    console.warn(
      `[withAndroidSmsPermissions] Notification icon not found: ${icon}`,
    );
    return;
  }

  await Promise.all(
    Object.values(DPI_VALUES).map(async ({ folderName, scale }) => {
      const drawableFolder = folderName.replace('mipmap', 'drawable');
      const dpiFolderPath = path.resolve(
        projectRoot,
        ANDROID_RES_PATH,
        drawableFolder,
      );
      if (!fs.existsSync(dpiFolderPath)) {
        fs.mkdirSync(dpiFolderPath, { recursive: true });
      }
      const iconSizePx = Math.round(24 * scale);
      const resizedIcon = (
        await generateImageAsync(
          { projectRoot, cacheType: 'android-notification' },
          {
            src: icon,
            width: iconSizePx,
            height: iconSizePx,
            resizeMode: 'cover',
            backgroundColor: 'transparent',
          },
        )
      ).source;
      fs.writeFileSync(
        path.resolve(dpiFolderPath, `${NOTIFICATION_ICON}.png`),
        resizedIcon,
      );
    }),
  );
}

module.exports = createRunOncePlugin(
  withAndroidSmsPermissions,
  'with-android-sms-permissions',
  '1.3.1',
);
