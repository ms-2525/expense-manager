/**
 * Print the SHA-256 of the unique release keystore (credentials.json).
 * Usage: npm run android:release-sha256
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  readReleaseKeystoreCredentials,
} = require('../plugins/withAndroidReleaseSigning');

const root = path.join(__dirname, '..');
const creds = readReleaseKeystoreCredentials(root);
if (!creds) {
  console.error(
    'print-android-release-sha256: missing credentials.json — the unique release key is not on this machine.',
  );
  process.exit(1);
}

const keystore = path.resolve(root, creds.keystorePath);
if (!fs.existsSync(keystore)) {
  console.error(`print-android-release-sha256: missing ${keystore}`);
  process.exit(1);
}

const result = spawnSync(
  'keytool',
  [
    '-list',
    '-v',
    '-keystore',
    keystore,
    '-alias',
    creds.keyAlias,
    '-storepass',
    creds.keystorePassword,
  ],
  { encoding: 'utf8' },
);

if (result.status !== 0) {
  console.error(result.stderr || result.stdout || 'keytool failed');
  process.exit(result.status || 1);
}

const out = `${result.stdout}\n${result.stderr}`;
const sha = out.match(/SHA256:\s*([0-9A-Fa-f:]+)/);
if (!sha) {
  console.error('print-android-release-sha256: SHA256 not found in keytool output');
  process.exit(1);
}

console.log(sha[1].trim());
console.log('');
console.log('Paste that SHA-256 into Android Developer Console for com.wmsgmanager.app.');
console.log('Colon-separated form is fine. If the form rejects colons, remove them.');
