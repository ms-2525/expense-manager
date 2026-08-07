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
  'expo.modules.notifications.large_notification_icon',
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
  'drawable-mdpi/notification_large_icon.png',
  'drawable-hdpi/notification_large_icon.png',
  'drawable-xhdpi/notification_large_icon.png',
  'drawable-xxhdpi/notification_large_icon.png',
  'drawable-xxxhdpi/notification_large_icon.png',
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

console.log('verify-android-sms: OK — manifest, colors, notification icons, get-sms gradle');
