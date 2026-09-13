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
  'android.permission.WAKE_LOCK',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_SHORT_SERVICE',
];

const REQUIRED_META = [
  'expo.modules.notifications.default_notification_icon',
  'expo.modules.notifications.default_notification_color',
  'expo.modules.notifications.large_notification_icon',
];

const REQUIRED_MANIFEST_PARTS = [
  'SmsLiveReceiver',
  'SmsLiveTaskService',
  'android.provider.Telephony.SMS_RECEIVED',
  'shortService',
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
const REQUIRED_SMS_LIVE_SOURCES = [
  `${SMS_JAVA_REL}/SmsLiveReceiver.kt`,
  `${SMS_JAVA_REL}/SmsLiveTaskService.kt`,
];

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
  if (rel.includes('SmsLiveTaskService') && !src.includes('SmsLiveTask')) {
    fail(`${rel} must reference headless task name SmsLiveTask`);
  }
  if (
    rel.includes('SmsLiveTaskService') &&
    !src.includes('putNull("originatingAddress")')
  ) {
    fail(`${rel} must null-safe originatingAddress for JS headless payload`);
  }
  if (
    rel.includes('SmsLiveTaskService') &&
    !src.includes('startForeground')
  ) {
    fail(`${rel} must startForeground so OEM cannot freeze the live tray path`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('catch (_error: Exception)')
  ) {
    fail(`${rel} must soft-catch startForegroundService failures`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('isJsListenerAlive')
  ) {
    fail(`${rel} must skip native only when the JS liveness file is fresh`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('sms_js_liveness')
  ) {
    fail(`${rel} must read sms_js_liveness (JS heartbeat)`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    src.includes('isUiInteractive')
  ) {
    fail(`${rel} must not skip native on isVisible / isUiInteractive`);
  }
  if (
    rel.includes('SmsLiveReceiver') &&
    !src.includes('startForegroundService')
  ) {
    fail(`${rel} must startForegroundService (not background startService)`);
  }
}

const HEADLESS_TASK = 'SmsLiveTask';
const indexJs = fs.readFileSync(path.join(__dirname, '../index.js'), 'utf8');
const headlessTs = fs.readFileSync(
  path.join(__dirname, '../capture/android/smsLiveHeadless.ts'),
  'utf8',
);
const pkgJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'),
);
if (pkgJson.main !== 'index.js') {
  fail(`package.json main must be index.js (got ${pkgJson.main}) so headless registers first`);
}
if (!indexJs.includes('registerHeadlessTask')) {
  fail('index.js must register the SMS headless task');
}
if (!headlessTs.includes(`SMS_LIVE_HEADLESS_TASK = '${HEADLESS_TASK}'`)) {
  fail(`smsLiveHeadless.ts must export task name ${HEADLESS_TASK}`);
}
const serviceSrc = fs.readFileSync(
  path.join(mainRoot, SMS_JAVA_REL, 'SmsLiveTaskService.kt'),
  'utf8',
);
if (!serviceSrc.includes(`const val TASK_NAME = "${HEADLESS_TASK}"`)) {
  fail(`SmsLiveTaskService.kt TASK_NAME must be ${HEADLESS_TASK}`);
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
    `proguard-rules.pro must keep ${RELEASE_APPLICATION_ID}.sms (live SMS receiver/service; written by smsLiveNativeSources on prebuild)`,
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
    'SmsLiveTaskService',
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
  'verify-android-sms: OK — manifest, colors, small+large tray icons, SmsLive sources, headless task name lock, get-sms gradle',
);
console.log(
  'verify-android-sms: NOTE — tray icon changes only appear after rebuild + reinstall of the APK (not Metro reload).',
);
