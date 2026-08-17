/**
 * Generate Android notification drawable assets:
 * - small: white silhouette (status bar)
 * - large: full-colour app mark (shade card left avatar)
 *
 * Run after icon asset changes or when android/ is missing drawables:
 *   node scripts/generate-notification-icon.js
 *
 * These files live under gitignored android/ — prebuild also writes them via
 * plugins/withAndroidSmsPermissions.js. Regenerating here is for local
 * rebuilds without a full prebuild.
 */

const fs = require('fs');
const path = require('path');

const { generateImageAsync } = require('@expo/image-utils');

const PROJECT_ROOT = path.resolve(__dirname, '..');
// Must be all-white + transparent (Android status-bar / tray silhouette rules).
const ICON = path.join(PROJECT_ROOT, 'assets/images/notification-icon.png');
// Full-colour launcher-style large icon for the notification shade card.
const LARGE_ICON = path.join(PROJECT_ROOT, 'assets/images/icon.png');
const ANDROID_RES = path.join(PROJECT_ROOT, 'android/app/src/main/res');
const NOTIFICATION_ICON = 'notification_icon';
const NOTIFICATION_LARGE_ICON = 'notification_large_icon';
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
  if (!fs.existsSync(LARGE_ICON)) {
    console.error(
      'Missing app icon at assets/images/icon.png — run: python scripts/generate_app_icon.py',
    );
    process.exit(1);
  }
  if (!fs.existsSync(ANDROID_RES)) {
    console.error(
      'android/app/src/main/res missing — run: npx expo prebuild --platform android',
    );
    process.exit(1);
  }

  await writeScaledIcons(ICON, NOTIFICATION_ICON, 24, 'android-notification');
  await writeScaledIcons(
    LARGE_ICON,
    NOTIFICATION_LARGE_ICON,
    64,
    'android-notification-large',
  );

  updateNotificationColor();
  console.log(
    'Done. Rebuild + reinstall the app for tray icons to update (Metro reload is not enough).',
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
