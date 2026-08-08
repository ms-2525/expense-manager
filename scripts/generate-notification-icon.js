/**
 * Generate Android notification small-icon drawable assets.
 * Run after npm install or when icon changes: node scripts/generate-notification-icon.js
 */

const fs = require('fs');
const path = require('path');

const { generateImageAsync } = require('@expo/image-utils');

const PROJECT_ROOT = path.resolve(__dirname, '..');
// Must be all-white + transparent (Android status-bar / tray silhouette rules).
const ICON = path.join(PROJECT_ROOT, 'assets/images/notification-icon.png');
const ANDROID_RES = path.join(PROJECT_ROOT, 'android/app/src/main/res');
const NOTIFICATION_ICON = 'notification_icon';
const NOTIFICATION_COLOR = '#00B4FF';
const COLORS_XML = path.join(
  PROJECT_ROOT,
  'android/app/src/main/res/values/colors.xml',
);

const DPI = {
  'drawable-mdpi': 1,
  'drawable-hdpi': 1.5,
  'drawable-xhdpi': 2,
  'drawable-xxhdpi': 3,
  'drawable-xxxhdpi': 4,
};

function updateNotificationColor() {
  if (!fs.existsSync(COLORS_XML)) return;
  let xml = fs.readFileSync(COLORS_XML, 'utf8');
  const next = xml.replace(
    /(<color name="notification_icon_color">)[^<]+(<\/color>)/,
    `$1${NOTIFICATION_COLOR}$2`,
  );
  if (next === xml) {
    console.warn(
      'colors.xml: notification_icon_color not updated (pattern not found)',
    );
    return;
  }
  fs.writeFileSync(COLORS_XML, next);
  console.log(`Updated ${COLORS_XML} → ${NOTIFICATION_COLOR}`);
}

async function writeScaledIcons(src, name, baselineDp, cacheType) {
  for (const [folder, scale] of Object.entries(DPI)) {
    const dir = path.join(ANDROID_RES, folder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const size = Math.round(baselineDp * scale);
    const { source } = await generateImageAsync(
      { projectRoot: PROJECT_ROOT, cacheType },
      {
        src,
        width: size,
        height: size,
        resizeMode: 'cover',
        backgroundColor: 'transparent',
      },
    );
    const out = path.join(dir, `${name}.png`);
    fs.writeFileSync(out, source);
    console.log(`Wrote ${out}`);
  }
}

async function main() {
  if (!fs.existsSync(ICON)) {
    console.error(
      'Missing notification icon at assets/images/notification-icon.png — run: python scripts/generate_app_icon.py',
    );
    process.exit(1);
  }

  await writeScaledIcons(ICON, NOTIFICATION_ICON, 24, 'android-notification');

  updateNotificationColor();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
