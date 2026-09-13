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
const {
  RELEASE_APPLICATION_ID,
  assertConfiguredReleasePackage,
} = require('./androidDevVariantIds');

const ANDROID_RES_PATH = 'android/app/src/main/res/';
/** Status-bar / small tray silhouette (white + transparent). */
const NOTIFICATION_ICON = 'notification_icon';
/**
 * Full-colour app mark for the shade card (left avatar).
 * expo-notifications reads this via META_DATA_LARGE_ICON_KEY.
 * Without it, many OEMs show the *installed* launcher icon — which stays the
 * default Expo mark until a full uninstall/reinstall of a rebuilt APK.
 */
const NOTIFICATION_LARGE_ICON = 'notification_large_icon';
const NOTIFICATION_ICON_COLOR = 'notification_icon_color';
const META_DATA_FCM_NOTIFICATION_ICON =
  'com.google.firebase.messaging.default_notification_icon';
const META_DATA_LOCAL_NOTIFICATION_ICON =
  'expo.modules.notifications.default_notification_icon';
const META_DATA_LOCAL_NOTIFICATION_LARGE_ICON =
  'expo.modules.notifications.large_notification_icon';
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
 * Writes small + large notification icons + SmsLive native sources so they
 * survive prebuild (android/ is gitignored).
 *
 * Icon changes do NOT apply via Metro reload — only after native rebuild +
 * reinstall of the APK on the device.
 */
function withAndroidSmsPermissions(config, props = {}) {
  const notificationColor = props.notificationColor ?? '#00B4FF';
  const notificationIcon =
    props.notificationIcon ?? './assets/images/notification-icon.png';
  const largeNotificationIcon =
    props.largeNotificationIcon ?? './assets/images/icon.png';
  assertConfiguredReleasePackage(config.android?.package);
  const androidPackage = RELEASE_APPLICATION_ID;

  config = withAndroidManifest(config, (config) => {
    // ensurePermissions mutates the manifest and returns a status map — do not assign it.
    AndroidConfig.Permissions.ensurePermissions(config.modResults, [
      'android.permission.READ_SMS',
      'android.permission.RECEIVE_SMS',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      'android.permission.WAKE_LOCK',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_SHORT_SERVICE',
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
      META_DATA_LOCAL_NOTIFICATION_LARGE_ICON,
      `@drawable/${NOTIFICATION_LARGE_ICON}`,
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
      await writeNotificationIconsAsync(
        projectRoot,
        notificationIcon,
        largeNotificationIcon,
      );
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

  const receiverName = '.sms.SmsLiveReceiver';
  const receiverAttrs = {
    'android:name': receiverName,
    'android:exported': 'true',
    'android:permission': 'android.permission.BROADCAST_SMS',
  };
  const existingReceiver = mainApplication.receiver.find(
    (r) => r.$?.['android:name'] === receiverName,
  );
  if (existingReceiver) {
    existingReceiver.$ = { ...existingReceiver.$, ...receiverAttrs };
  } else {
    mainApplication.receiver.push({
      $: receiverAttrs,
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

  const serviceName = '.sms.SmsLiveTaskService';
  const serviceAttrs = {
    'android:name': serviceName,
    'android:exported': 'false',
    'android:foregroundServiceType': 'shortService',
  };
  const existingService = mainApplication.service.find(
    (s) => s.$?.['android:name'] === serviceName,
  );
  if (existingService) {
    existingService.$ = { ...existingService.$, ...serviceAttrs };
  } else {
    mainApplication.service.push({ $: serviceAttrs });
  }
}

/**
 * Small icon: 24dp white silhouette (status bar).
 * Large icon: 64dp full-colour app mark (shade card avatar on the left).
 */
async function writeNotificationIconsAsync(
  projectRoot,
  iconPath,
  largeIconPath,
) {
  const icon = path.resolve(projectRoot, iconPath);
  if (!fs.existsSync(icon)) {
    console.warn(
      `[withAndroidSmsPermissions] Notification icon not found: ${icon}`,
    );
  } else {
    await writeScaledDrawable(
      projectRoot,
      icon,
      NOTIFICATION_ICON,
      24,
      'android-notification',
    );
  }

  const largeIcon = path.resolve(projectRoot, largeIconPath);
  if (!fs.existsSync(largeIcon)) {
    console.warn(
      `[withAndroidSmsPermissions] Large notification icon not found: ${largeIcon}`,
    );
    return;
  }

  await writeScaledDrawable(
    projectRoot,
    largeIcon,
    NOTIFICATION_LARGE_ICON,
    64,
    'android-notification-large',
  );
}

async function writeScaledDrawable(
  projectRoot,
  srcPath,
  resourceName,
  baselineDp,
  cacheType,
) {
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
      const iconSizePx = Math.round(baselineDp * scale);
      const resizedIcon = (
        await generateImageAsync(
          { projectRoot, cacheType },
          {
            src: srcPath,
            width: iconSizePx,
            height: iconSizePx,
            resizeMode: 'cover',
            backgroundColor: 'transparent',
          },
        )
      ).source;
      fs.writeFileSync(
        path.resolve(dpiFolderPath, `${resourceName}.png`),
        resizedIcon,
      );
    }),
  );
}

module.exports = createRunOncePlugin(
  withAndroidSmsPermissions,
  'with-android-sms-permissions',
  // Bump when icon write paths or SmsLive Kotlin change so prebuild re-applies.
  '1.8.0',
);
