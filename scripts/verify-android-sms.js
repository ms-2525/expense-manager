/**
 * Pre-build check: SMS + notification permissions in committed AndroidManifest.
 * Usage: node scripts/verify-android-sms.js
 */

const fs = require('fs');
const path = require('path');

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
];

const REQUIRED_MANIFEST_PARTS = [
  'SmsLiveReceiver',
  'SmsLiveTaskService',
  'android.provider.Telephony.SMS_RECEIVED',
];

const REQUIRED_DRAWABLES = [
  'drawable-mdpi/notification_icon.png',
  'drawable-hdpi/notification_icon.png',
  'drawable-xhdpi/notification_icon.png',
  'drawable-xxhdpi/notification_icon.png',
  'drawable-xxxhdpi/notification_icon.png',
];

/** Manifest declares these; without sources every SMS_RECEIVED fails to instantiate. */
const REQUIRED_SMS_LIVE_SOURCES = [
  'java/com/expensemanager/app/sms/SmsLiveReceiver.kt',
  'java/com/expensemanager/app/sms/SmsLiveTaskService.kt',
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
    fail(`Missing meta-data ${meta} in AndroidManifest.xml`);
  }
}

for (const part of REQUIRED_MANIFEST_PARTS) {
  if (!manifest.includes(part)) {
    fail(`Missing ${part} in AndroidManifest.xml (live background SMS path)`);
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
}

const mainRoot = path.join(__dirname, '../android/app/src/main');
for (const rel of REQUIRED_SMS_LIVE_SOURCES) {
  const p = path.join(mainRoot, rel);
  if (!fs.existsSync(p)) {
    fail(
      `Missing ${rel} — run: node -e "require('./plugins/smsLiveNativeSources').writeSmsLiveNativeSources(process.cwd(), 'com.expensemanager.app')" or npx expo prebuild --platform android`,
    );
  }
  const src = fs.readFileSync(p, 'utf8');
  if (!src.includes('package com.expensemanager.app.sms')) {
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
    rel.includes('SmsLiveReceiver') &&
    !src.includes('catch (_error: Exception)')
  ) {
    fail(`${rel} must soft-catch startService failures`);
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
  path.join(mainRoot, 'java/com/expensemanager/app/sms/SmsLiveTaskService.kt'),
  'utf8',
);
if (!serviceSrc.includes(`const val TASK_NAME = "${HEADLESS_TASK}"`)) {
  fail(`SmsLiveTaskService.kt TASK_NAME must be ${HEADLESS_TASK}`);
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
  'verify-android-sms: OK — manifest, colors, icons, SmsLive sources, headless task name lock, get-sms gradle',
);
