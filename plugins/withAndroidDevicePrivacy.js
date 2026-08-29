/**
 * Device privacy for the Android APK (survives prebuild; `/android` is gitignored).
 *
 * - Android Auto Backup off (`allowBackup=false`) plus extraction rules so
 *   Google Drive / device-to-device copy cannot take the SQLite books, SMS
 *   text, or receipts. In-app Full backup / Excel stay the only export path.
 * - Strip `SYSTEM_ALERT_WINDOW` from **main / release**. Debug keeps it for
 *   Expo Dev Client’s developer menu. Product JS never requests overlay.
 *
 * Microphone: `expo-image-picker` `microphonePermission: false` in app.json
 * (blocks `RECORD_AUDIO`). Do not add a second block here.
 *
 * Also set `android.allowBackup: false` in app.json (Expo’s withAllowBackup).
 * This plugin re-applies it so a missing app.json key cannot turn backup on.
 */

const fs = require('fs');
const path = require('path');

const {
  withAndroidManifest,
  withDangerousMod,
  AndroidConfig,
  createRunOncePlugin,
} = require('expo/config-plugins');

const OVERLAY_PERMISSION = 'android.permission.SYSTEM_ALERT_WINDOW';

const BACKUP_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <exclude domain="root" />
    <exclude domain="file" />
    <exclude domain="database" />
    <exclude domain="sharedpref" />
    <exclude domain="external" />
</full-backup-content>
`;

const DATA_EXTRACTION_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="root" />
        <exclude domain="file" />
        <exclude domain="database" />
        <exclude domain="sharedpref" />
        <exclude domain="external" />
    </cloud-backup>
    <device-transfer>
        <exclude domain="root" />
        <exclude domain="file" />
        <exclude domain="database" />
        <exclude domain="sharedpref" />
        <exclude domain="external" />
    </device-transfer>
</data-extraction-rules>
`;

const RELEASE_OVERLAY_BLOCK_XML = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove" />
</manifest>
`;

function isOverlayPermissionItem(item) {
  return item?.$?.['android:name'] === OVERLAY_PERMISSION;
}

function stripMainOverlayPermission(androidManifest) {
  const keys = ['uses-permission', 'uses-permission-sdk-23'];
  for (const key of keys) {
    const list = androidManifest.manifest[key];
    if (!Array.isArray(list)) continue;
    const next = list.filter((item) => !isOverlayPermissionItem(item));
    if (next.length === 0) {
      delete androidManifest.manifest[key];
    } else {
      androidManifest.manifest[key] = next;
    }
  }
  return androidManifest;
}

function getMainApplication(androidManifest) {
  const apps = androidManifest.manifest?.application;
  if (!Array.isArray(apps) || apps.length === 0) return null;
  return (
    apps.find((e) =>
      String(e?.$?.['android:name'] ?? '').endsWith('.MainApplication'),
    ) ??
    apps[0] ??
    null
  );
}

function applyBackupDisabled(androidManifest) {
  const application = getMainApplication(androidManifest);
  if (!application || !application.$) {
    throw new Error(
      'withAndroidDevicePrivacy: missing <application> in AndroidManifest',
    );
  }
  application.$['android:allowBackup'] = 'false';
  application.$['android:fullBackupContent'] = '@xml/backup_rules';
  application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
  return androidManifest;
}

function ensureDebugOverlayPermissionXml(contents) {
  if (contents.includes(OVERLAY_PERMISSION)) return contents;
  if (!/<manifest\b/.test(contents)) {
    throw new Error(
      'withAndroidDevicePrivacy: debug AndroidManifest.xml has no <manifest>',
    );
  }
  return contents.replace(
    /<manifest\b[^>]*>/,
    (open) =>
      `${open}\n    <uses-permission android:name="${OVERLAY_PERMISSION}"/>`,
  );
}

function writeFileIfChanged(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === contents) {
    return;
  }
  fs.writeFileSync(filePath, contents);
}

function withAndroidDevicePrivacyManifest(config) {
  return withAndroidManifest(config, (config) => {
    config.modResults = AndroidConfig.Manifest.ensureToolsAvailable(
      config.modResults,
    );
    stripMainOverlayPermission(config.modResults);
    applyBackupDisabled(config.modResults);
    return config;
  });
}

function withAndroidDevicePrivacyFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const root = modConfig.modRequest.platformProjectRoot;
      const xmlDir = path.join(root, 'app', 'src', 'main', 'res', 'xml');
      writeFileIfChanged(path.join(xmlDir, 'backup_rules.xml'), BACKUP_RULES_XML);
      writeFileIfChanged(
        path.join(xmlDir, 'data_extraction_rules.xml'),
        DATA_EXTRACTION_RULES_XML,
      );
      writeFileIfChanged(
        path.join(root, 'app', 'src', 'release', 'AndroidManifest.xml'),
        RELEASE_OVERLAY_BLOCK_XML,
      );

      const debugManifestPath = path.join(
        root,
        'app',
        'src',
        'debug',
        'AndroidManifest.xml',
      );
      if (fs.existsSync(debugManifestPath)) {
        const original = fs.readFileSync(debugManifestPath, 'utf8');
        const updated = ensureDebugOverlayPermissionXml(original);
        if (updated !== original) {
          fs.writeFileSync(debugManifestPath, updated);
        }
      }
      return modConfig;
    },
  ]);
}

function withAndroidDevicePrivacy(config) {
  config = withAndroidDevicePrivacyManifest(config);
  config = withAndroidDevicePrivacyFiles(config);
  return config;
}

module.exports = createRunOncePlugin(
  withAndroidDevicePrivacy,
  'withAndroidDevicePrivacy',
  '1.0.0',
);
module.exports.OVERLAY_PERMISSION = OVERLAY_PERMISSION;
module.exports.stripMainOverlayPermission = stripMainOverlayPermission;
module.exports.applyBackupDisabled = applyBackupDisabled;
module.exports.ensureDebugOverlayPermissionXml = ensureDebugOverlayPermissionXml;
module.exports.BACKUP_RULES_XML = BACKUP_RULES_XML;
module.exports.DATA_EXTRACTION_RULES_XML = DATA_EXTRACTION_RULES_XML;
module.exports.RELEASE_OVERLAY_BLOCK_XML = RELEASE_OVERLAY_BLOCK_XML;
