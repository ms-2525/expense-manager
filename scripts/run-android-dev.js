/**
 * Launch the debug APK (`{release}.dev` from androidDevVariantIds.js).
 *
 * Expo CLI reads defaultConfig.applicationId (the release id) and then looks
 * for that package on the phone. Debug uses applicationIdSuffix ".dev", so a
 * bare `expo run:android` installs **WM$G - Dev** then errors:
 *   No development build ({release id}) for this project is installed.
 *
 * Always pass `--app-id` from androidDevVariantIds.js. Keep app.json
 * android.package equal to RELEASE_APPLICATION_ID (Kotlin / SMS namespace).
 *
 * Extra argv after this script is forwarded (e.g. --device, --no-bundler).
 */
const { spawn } = require('child_process');
const path = require('path');
const { DEV_APPLICATION_ID } = require('../plugins/androidDevVariantIds');

const extra = process.argv.slice(2);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(
  npx,
  ['expo', 'run:android', '--app-id', DEV_APPLICATION_ID, ...extra],
  {
    stdio: 'inherit',
    cwd: path.join(__dirname, '..'),
    env: process.env,
  },
);
child.on('error', (err) => {
  console.error(err);
  process.exit(1);
});
child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
