/**
 * Generate Android notification_icon drawable assets (expo-notifications shape).
 * Run after npm install or when icon changes: node scripts/generate-notification-icon.js
 */

const fs = require('fs');
const path = require('path');

const { generateImageAsync } = require('@expo/image-utils');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const ICON = path.join(PROJECT_ROOT, 'assets/images/icon.png');
const ANDROID_RES = path.join(PROJECT_ROOT, 'android/app/src/main/res');
const NOTIFICATION_ICON = 'notification_icon';

const DPI = {
  'drawable-mdpi': 1,
  'drawable-hdpi': 1.5,
  'drawable-xhdpi': 2,
  'drawable-xxhdpi': 3,
  'drawable-xxxhdpi': 4,
};

async function main() {
  if (!fs.existsSync(ICON)) {
    console.error('Missing app icon at assets/images/icon.png');
    process.exit(1);
  }

  for (const [folder, scale] of Object.entries(DPI)) {
    const dir = path.join(ANDROID_RES, folder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const size = Math.round(24 * scale);
    const { source } = await generateImageAsync(
      { projectRoot: PROJECT_ROOT, cacheType: 'android-notification' },
      {
        src: ICON,
        width: size,
        height: size,
        resizeMode: 'cover',
        backgroundColor: 'transparent',
      },
    );
    const out = path.join(dir, `${NOTIFICATION_ICON}.png`);
    fs.writeFileSync(out, source);
    console.log(`Wrote ${out}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
