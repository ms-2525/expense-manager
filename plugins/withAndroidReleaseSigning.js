/**
 * Release APKs must be signed with a unique keystore (not the RN debug cert).
 * Reads gitignored credentials.json at the project root (Expo shape).
 * `/android` is gitignored — this plugin must survive prebuild.
 *
 * Debug stays on android/app/debug.keystore. Missing credentials.json skips
 * the rewrite so Dev Client prebuild still works on a machine without secrets.
 */

const fs = require('fs');
const path = require('path');

const { withDangerousMod, createRunOncePlugin } = require('expo/config-plugins');

const CREDENTIALS_REL = 'credentials.json';

function findMatchingClose(source, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findNamedBlock(source, name, from = 0) {
  const re = new RegExp(`\\b${name}\\s*\\{`);
  const slice = source.slice(from);
  const match = slice.match(re);
  if (!match || match.index === undefined) return null;
  const open = from + match.index + match[0].length - 1;
  const close = findMatchingClose(source, open);
  if (close < 0) return null;
  return { open, close };
}

function findNestedBlock(source, names) {
  let from = 0;
  let parentClose = source.length;
  let block = null;
  for (const name of names) {
    const re = new RegExp(`\\b${name}\\s*\\{`);
    const slice = source.slice(from, parentClose);
    const match = slice.match(re);
    if (!match || match.index === undefined) return null;
    const open = from + match.index + match[0].length - 1;
    const close = findMatchingClose(source, open);
    if (close < 0 || close > parentClose) return null;
    block = { open, close };
    from = open + 1;
    parentClose = close;
  }
  return block;
}

function indentOfLineBefore(source, idx) {
  const lineStart = source.lastIndexOf('\n', idx - 1) + 1;
  const line = source.slice(lineStart, idx);
  const match = line.match(/^[ \t]*/);
  return match ? match[0] : '            ';
}

function replaceBlockBody(source, block, nextBody) {
  const closeIndent = indentOfLineBefore(source, block.open);
  const body = nextBody.endsWith('\n') ? nextBody : `${nextBody}\n`;
  return source.slice(0, block.open + 1) + body + closeIndent + source.slice(block.close);
}

function groovySingleQuote(value, field) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`withAndroidReleaseSigning: missing ${field}`);
  }
  if (/['\\\n\r]/.test(value)) {
    throw new Error(
      `withAndroidReleaseSigning: ${field} must not contain quotes or backslashes`,
    );
  }
  return `'${value}'`;
}

function posixKeystorePath(keystorePath) {
  if (typeof keystorePath !== 'string' || keystorePath.length === 0) {
    throw new Error('withAndroidReleaseSigning: missing keystorePath');
  }
  if (path.isAbsolute(keystorePath) || keystorePath.includes('..')) {
    throw new Error(
      'withAndroidReleaseSigning: keystorePath must be a relative path under the project root',
    );
  }
  return keystorePath.replace(/\\/g, '/');
}

function releaseSigningBody(indent, creds) {
  const rel = posixKeystorePath(creds.keystorePath);
  return [
    '',
    `${indent}storeFile file("\${projectRoot}/${rel}")`,
    `${indent}storePassword ${groovySingleQuote(creds.keystorePassword, 'keystorePassword')}`,
    `${indent}keyAlias ${groovySingleQuote(creds.keyAlias, 'keyAlias')}`,
    `${indent}keyPassword ${groovySingleQuote(creds.keyPassword, 'keyPassword')}`,
    '',
  ].join('\n');
}

function upsertSigningConfigsRelease(source, creds) {
  const signing = findNamedBlock(source, 'signingConfigs');
  if (!signing) {
    throw new Error('withAndroidReleaseSigning: missing signingConfigs { }');
  }
  const release = findNestedBlock(source, ['signingConfigs', 'release']);
  const indent = `${indentOfLineBefore(source, signing.open)}        `;
  const body = releaseSigningBody(indent, creds);
  if (release) {
    return replaceBlockBody(source, release, body);
  }
  const blockIndent = indentOfLineBefore(source, signing.open);
  const beforeClose = source.slice(0, signing.close).replace(/[\s\n\r]*$/, '');
  return `${beforeClose}\n${blockIndent}    release {${body}${blockIndent}    }\n${blockIndent}${source.slice(signing.close)}`;
}

function setReleaseBuildSigningConfig(source) {
  const block = findNestedBlock(source, ['buildTypes', 'release']);
  if (!block) {
    throw new Error('withAndroidReleaseSigning: missing buildTypes.release { }');
  }
  const body = source.slice(block.open + 1, block.close);
  if (/\bsigningConfig\s+signingConfigs\.release\b/.test(body)) {
    return source;
  }
  if (/\bsigningConfig\s+signingConfigs\.debug\b/.test(body)) {
    return replaceBlockBody(
      source,
      block,
      body.replace(
        /\bsigningConfig\s+signingConfigs\.debug\b/,
        'signingConfig signingConfigs.release',
      ),
    );
  }
  const indent = `${indentOfLineBefore(source, block.open)}    `;
  const beforeClose = source.slice(0, block.close).replace(/[\s\n\r]*$/, '');
  return `${beforeClose}\n${indent}signingConfig signingConfigs.release\n${indentOfLineBefore(source, block.open)}${source.slice(block.close)}`;
}

function applyAndroidReleaseSigningGradle(contents, creds) {
  let next = upsertSigningConfigsRelease(contents, creds);
  next = setReleaseBuildSigningConfig(next);
  const releaseBuild = findNestedBlock(next, ['buildTypes', 'release']);
  const releaseBody = next.slice(releaseBuild.open + 1, releaseBuild.close);
  if (!/\bsigningConfig\s+signingConfigs\.release\b/.test(releaseBody)) {
    throw new Error(
      'withAndroidReleaseSigning: release buildType must use signingConfigs.release',
    );
  }
  if (/\bsigningConfig\s+signingConfigs\.debug\b/.test(releaseBody)) {
    throw new Error(
      'withAndroidReleaseSigning: release buildType must not keep signingConfigs.debug',
    );
  }
  return next;
}

function readReleaseKeystoreCredentials(projectRoot) {
  const credPath = path.join(projectRoot, CREDENTIALS_REL);
  if (!fs.existsSync(credPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const keystore = parsed?.android?.keystore;
  if (!keystore || typeof keystore !== 'object') {
    throw new Error(
      'withAndroidReleaseSigning: credentials.json must have android.keystore',
    );
  }
  return keystore;
}

function withAndroidReleaseSigning(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const creds = readReleaseKeystoreCredentials(projectRoot);
      if (!creds) {
        console.warn(
          'withAndroidReleaseSigning: no credentials.json — release APK would still use the debug key. Copy credentials.json + the .keystore file onto this machine.',
        );
        return modConfig;
      }
      const gradlePath = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'build.gradle',
      );
      if (!fs.existsSync(gradlePath)) {
        throw new Error(`withAndroidReleaseSigning: missing ${gradlePath}`);
      }
      const original = fs.readFileSync(gradlePath, 'utf8');
      const updated = applyAndroidReleaseSigningGradle(original, creds);
      if (updated !== original) {
        fs.writeFileSync(gradlePath, updated);
      }
      return modConfig;
    },
  ]);
}

module.exports = createRunOncePlugin(
  withAndroidReleaseSigning,
  'withAndroidReleaseSigning',
  '1.0.0',
);
module.exports.applyAndroidReleaseSigningGradle = applyAndroidReleaseSigningGradle;
module.exports.readReleaseKeystoreCredentials = readReleaseKeystoreCredentials;
module.exports.CREDENTIALS_REL = CREDENTIALS_REL;
