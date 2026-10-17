/**
 * Pre-build check: SMS + notification permissions, tray icons, SmsLive sources.
 * Usage: node scripts/verify-android-sms.js
 *
 * Tray icons are native APK resources. Passing this script does NOT prove the
 * phone has the new icon — only that android/ is ready for a rebuild.
 * After icon changes: rebuild + uninstall/reinstall on device.
 */

const fs = require('fs');
const path = require('path');
const { smsLiveReceiverSource } = require('../plugins/smsLiveNativeSources');
const {
  RELEASE_APPLICATION_ID,
  DEV_APPLICATION_ID,
  DEV_APPLICATION_ID_SUFFIX,
} = require('../plugins/androidDevVariantIds');

const appJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'),
);
if (appJson.expo?.android?.package !== RELEASE_APPLICATION_ID) {
  fail(
    `app.json expo.android.package must be ${RELEASE_APPLICATION_ID} (plugins/androidDevVariantIds.js)`,
  );
}

const MANIFEST = path.join(
  __dirname,
  '../android/app/src/main/AndroidManifest.xml',
);
const COLORS = path.join(
  __dirname,
  '../android/app/src/main/res/values/colors.xml',
);

const REQUIRED_PERMISSIONS = [
  'android.permission.READ_SMS',
  'android.permission.RECEIVE_SMS',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
];

const REQUIRED_META = [
  'expo.modules.notifications.default_notification_icon',
  'expo.modules.notifications.default_notification_color',
  'expo.modules.notifications.large_notification_icon',
];

const REQUIRED_MANIFEST_PARTS = [
  'SmsLiveReceiver',
  'android.provider.Telephony.SMS_RECEIVED',
  '@drawable/notification_icon',
  '@drawable/notification_large_icon',
];

const REQUIRED_DRAWABLES = [
  'drawable-mdpi/notification_icon.png',
  'drawable-hdpi/notification_icon.png',
  'drawable-xhdpi/notification_icon.png',
  'drawable-xxhdpi/notification_icon.png',
  'drawable-xxxhdpi/notification_icon.png',
  'drawable-mdpi/notification_large_icon.png',
  'drawable-hdpi/notification_large_icon.png',
  'drawable-xhdpi/notification_large_icon.png',
  'drawable-xxhdpi/notification_large_icon.png',
  'drawable-xxxhdpi/notification_large_icon.png',
];

/** Manifest declares these; without sources every SMS_RECEIVED fails to instantiate. */
const SMS_JAVA_REL = `java/${RELEASE_APPLICATION_ID.replace(/\./g, '/')}/sms`;
const REQUIRED_SMS_LIVE_SOURCES = [`${SMS_JAVA_REL}/SmsLiveReceiver.kt`];

function fail(msg) {
  console.error(`verify-android-sms: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(MANIFEST)) {
  fail('android/app/src/main/AndroidManifest.xml not found — run expo prebuild or restore android/');
}

const manifest = fs.readFileSync(MANIFEST, 'utf8');
for (const perm of REQUIRED_PERMISSIONS) {
  if (!manifest.includes(perm)) {
    fail(`Missing permission ${perm} in AndroidManifest.xml`);
  }
}

for (const meta of REQUIRED_META) {
  if (!manifest.includes(meta)) {
    fail(
      `Missing meta-data ${meta} in AndroidManifest.xml — re-run prebuild so withAndroidSmsPermissions writes tray icons`,
    );
  }
}

for (const part of REQUIRED_MANIFEST_PARTS) {
  if (!manifest.includes(part)) {
    fail(`Missing ${part} in AndroidManifest.xml (live background SMS / tray icon path)`);
  }
}

if (!fs.existsSync(COLORS)) {
  fail('Missing android/app/src/main/res/values/colors.xml');
}

const colors = fs.readFileSync(COLORS, 'utf8');
if (!colors.includes('notification_icon_color')) {
  fail('Missing notification_icon_color in colors.xml');
}

const resRoot = path.join(__dirname, '../android/app/src/main/res');
for (const rel of REQUIRED_DRAWABLES) {
  const p = path.join(resRoot, rel);
  if (!fs.existsSync(p)) {
    fail(`Missing ${rel} — run: node scripts/generate-notification-icon.js`);
  }
  const size = fs.statSync(p).size;
  // Empty or tiny files mean generateImage failed silently.
  if (size < 100) {
    fail(`${rel} is too small (${size} bytes) — regenerate notification icons`);
  }
}

// Small icon must be white silhouette (not a full-colour Expo mark).
// Heuristic: file should not be huge (full-colour 24dp is still small) and
// source assets must exist with expected names.
const sourceSmall = path.join(
  __dirname,
  '../assets/images/notification-icon.png',
);
const sourceLarge = path.join(__dirname, '../assets/images/icon.png');
if (!fs.existsSync(sourceSmall)) {
  fail('Missing assets/images/notification-icon.png (white tray silhouette)');
}
if (!fs.existsSync(sourceLarge)) {
  fail('Missing assets/images/icon.png (full-colour large tray icon)');
}

const mainRoot = path.join(__dirname, '../android/app/src/main');
for (const rel of REQUIRED_SMS_LIVE_SOURCES) {
  const p = path.join(mainRoot, rel);
  if (!fs.existsSync(p)) {
    fail(
      `Missing ${rel} — run: node -e "require('./plugins/smsLiveNativeSources').writeSmsLiveNativeSources(process.cwd(), '${RELEASE_APPLICATION_ID}')" or npx expo prebuild --platform android`,
    );
  }
  const src = fs.readFileSync(p, 'utf8');
  if (!src.includes(`package ${RELEASE_APPLICATION_ID}.sms`)) {
    fail(`${rel} has unexpected package declaration`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    src.replace(/\r\n/g, '\n') !== smsLiveReceiverSource(RELEASE_APPLICATION_ID)
  ) {
    fail(`${rel} is stale — regenerate it with writeSmsLiveNativeSources before rebuilding the APK`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    /isJsListenerAlive|sms_js_liveness|JS_LIVENESS/.test(src)
  ) {
    fail(`${rel} must own live SMS notifications in every app state — regenerate native sources to remove JS heartbeat gating`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('sms_live_native.json')
  ) {
    fail(`${rel} must read sms_live_native.json (live toggle + keywords)`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    src.includes('isUiInteractive')
  ) {
    fail(`${rel} must not skip native on isVisible / isUiInteractive`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('NotificationManagerCompat')
  ) {
    fail(`${rel} must post the Bank SMS tray item itself (NotificationCompat)`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    src.includes('startForegroundService')
  ) {
    fail(`${rel} must not start a foreground service / headless JS task`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    src.includes('HeadlessJsTaskService')
  ) {
    fail(`${rel} must not boot Headless JS — that waits for the UI thread`);
  }
}

const staleService = path.join(mainRoot, SMS_JAVA_REL, 'SmsLiveTaskService.kt');
if (fs.existsSync(staleService)) {
  fail('SmsLiveTaskService.kt must be deleted — live SMS posts from the receiver');
}
if (manifest.includes('SmsLiveTaskService')) {
  fail('AndroidManifest must not declare SmsLiveTaskService');
}
const indexJs = fs.readFileSync(path.join(__dirname, '../index.js'), 'utf8');
if (indexJs.includes('registerHeadlessTask')) {
  fail('index.js must not register a live-SMS headless task');
}

if (!manifest.includes('android.permission.BROADCAST_SMS')) {
  fail('SmsLiveReceiver must require BROADCAST_SMS');
}

const gradlePath = path.join(__dirname, '../android/app/build.gradle');
if (!fs.existsSync(gradlePath)) {
  fail('android/app/build.gradle not found — run expo prebuild or restore android/');
}
const gradle = fs.readFileSync(gradlePath, 'utf8');
const namespaceRe = new RegExp(
  `namespace\\s+['"]${RELEASE_APPLICATION_ID.replace(/\./g, '\\.')}['"]`,
);
const defaultIdRe = new RegExp(
  `defaultConfig\\s*\\{[\\s\\S]*?applicationId\\s+['"]${RELEASE_APPLICATION_ID.replace(/\./g, '\\.')}['"]`,
);
const defaultDevIdRe = new RegExp(
  `defaultConfig\\s*\\{[\\s\\S]*?applicationId\\s+['"]${DEV_APPLICATION_ID.replace(/\./g, '\\.')}['"]`,
);
const suffixRe = new RegExp(
  `applicationIdSuffix\\s+['"]\\${DEV_APPLICATION_ID_SUFFIX}['"]`,
);
if (!namespaceRe.test(gradle)) {
  fail(`app/build.gradle namespace must stay ${RELEASE_APPLICATION_ID} (SMS Kotlin)`);
}
if (!defaultIdRe.test(gradle)) {
  fail(
    `app/build.gradle defaultConfig.applicationId must be ${RELEASE_APPLICATION_ID} (release APK). Debug uses applicationIdSuffix "${DEV_APPLICATION_ID_SUFFIX}" — do not put applicationId on buildTypes.release (AGP 8 rejects it).`,
  );
}
if (defaultDevIdRe.test(gradle)) {
  fail(
    `app/build.gradle defaultConfig.applicationId must not be ${DEV_APPLICATION_ID} — that would ship the release APK under the Dev id`,
  );
}
if (!suffixRe.test(gradle)) {
  fail(
    `app/build.gradle debug must set applicationIdSuffix "${DEV_APPLICATION_ID_SUFFIX}" so Dev can sit next to release`,
  );
}
const releaseBlock = gradle.match(/buildTypes\s*\{[\s\S]*?\brelease\s*\{([\s\S]*?)\n\s*\}/);
if (releaseBlock && /\bapplicationId\s+['"]/.test(releaseBlock[1])) {
  fail(
    'app/build.gradle release { } must not set applicationId — AGP 8 BuildType has no applicationId() (assembleRelease fails)',
  );
}

const credPath = path.join(__dirname, '../credentials.json');
if (fs.existsSync(credPath)) {
  if (!gradle.includes('signingConfigs.release')) {
    fail(
      'credentials.json exists but app/build.gradle has no signingConfigs.release — re-run prebuild so withAndroidReleaseSigning applies',
    );
  }
  if (releaseBlock && /\bsigningConfig\s+signingConfigs\.debug\b/.test(releaseBlock[1])) {
    fail(
      'app/build.gradle release { } still uses signingConfigs.debug — unique release keystore is not wired',
    );
  }
}

const proguardPath = path.join(__dirname, '../android/app/proguard-rules.pro');
if (!fs.existsSync(proguardPath)) {
  fail('Missing android/app/proguard-rules.pro');
}
const proguard = fs.readFileSync(proguardPath, 'utf8');
if (!proguard.includes(`${RELEASE_APPLICATION_ID}.sms`)) {
  fail(
    `proguard-rules.pro must keep ${RELEASE_APPLICATION_ID}.sms (live SMS receiver; written by smsLiveNativeSources on prebuild)`,
  );
}

const packagedReleaseManifest = path.join(
  __dirname,
  '../android/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml',
);
if (fs.existsSync(packagedReleaseManifest)) {
  const releaseManifest = fs.readFileSync(packagedReleaseManifest, 'utf8');
  if (!releaseManifest.includes(`package="${RELEASE_APPLICATION_ID}"`)) {
    fail(`Release merged manifest package must be ${RELEASE_APPLICATION_ID}`);
  }
  if (releaseManifest.includes(`package="${DEV_APPLICATION_ID}"`)) {
    fail('Release merged manifest must not use the Dev .dev package');
  }
  for (const part of [
    'READ_SMS',
    'RECEIVE_SMS',
    'POST_NOTIFICATIONS',
    'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'SmsLiveReceiver',
    'notification_icon',
    'notification_large_icon',
  ]) {
    if (!releaseManifest.includes(part)) {
      fail(`Release merged manifest missing ${part}`);
    }
  }
}

const getSmsGradle = path.join(
  __dirname,
  '../node_modules/react-native-get-sms-android/android/build.gradle',
);
if (fs.existsSync(getSmsGradle)) {
  const gradle = fs.readFileSync(getSmsGradle, 'utf8');
  if (gradle.includes('jcenter()')) {
    fail(
      'react-native-get-sms-android still uses jcenter() — run npm install && patch applies, or fix build.gradle',
    );
  }
}

console.log(
  'verify-android-sms: OK — manifest, colors, small+large tray icons, SmsLive receiver posts tray, get-sms gradle',
);
console.log(
  'verify-android-sms: NOTE — tray icon changes only appear after rebuild + reinstall of the APK (not Metro reload).',
);
