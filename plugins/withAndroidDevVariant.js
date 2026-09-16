/**
 * Debug APK sits next to the release APK on the same phone.
 *
 * Release (`assembleRelease`) stays:
 *   applicationId from androidDevVariantIds.js · launcher WM$G
 *
 * Debug (`npm run android` / Metro dev client) becomes:
 *   applicationId {release}.dev · launcher WM$G - Dev
 *
 * Expo CLI does not read applicationIdSuffix. Launch with
 * `scripts/run-android-dev.js` (`--app-id` = DEV_APPLICATION_ID). A bare
 * `npx expo run:android` installs Dev then looks for the release id.
 *
 * AGP 8 only allows `applicationId` on `defaultConfig` / product flavors —
 * **not** on `buildTypes`. Debug uses `applicationIdSuffix ".dev"`. Do not
 * put `applicationId` inside `release { }` (Gradle evaluation fails).
 *
 * Keep `app.json` android.package equal to RELEASE_APPLICATION_ID (Kotlin
 * namespace + SMS plugin `{id}.sms`). Never set it to `.dev`.
 *
 * `/android` is gitignored — this plugin must survive prebuild.
 */

const fs = require('fs');
const path = require('path');

const { withFinalizedMod, createRunOncePlugin } = require('expo/config-plugins');
const {
  RELEASE_APPLICATION_ID,
  DEV_APPLICATION_ID,
  DEV_APPLICATION_ID_SUFFIX,
  DEV_LAUNCHER_NAME,
  assertConfiguredReleasePackage,
} = require('./androidDevVariantIds');

const DEBUG_APP_NAME_LINE = `resValue 'string', 'app_name', '${DEV_LAUNCHER_NAME}'`;
const DEBUG_ID_SUFFIX_LINE = `applicationIdSuffix "${DEV_APPLICATION_ID_SUFFIX}"`;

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
  let block = null;
  for (const name of names) {
    block = findNamedBlock(source, name, from);
    if (!block) return null;
    from = block.open + 1;
  }
  return block;
}

function indentOfLineBefore(source, idx) {
  const lineStart = source.lastIndexOf('\n', idx - 1) + 1;
  const line = source.slice(lineStart, idx);
  const match = line.match(/^[ \t]*/);
  return match ? match[0] : '            ';
}

function insertLineBeforeClose(source, block, line) {
  const body = source.slice(block.open + 1, block.close);
  if (body.includes(line)) return source;
  const blockIndent = indentOfLineBefore(source, block.open);
  const indent = `${blockIndent}    `;
  const beforeClose = source.slice(0, block.close).replace(/[\s\n\r]*$/, '');
  return `${beforeClose}\n${indent}${line}\n${blockIndent}${source.slice(block.close)}`;
}

function replaceBlockBody(source, block, nextBody) {
  return source.slice(0, block.open + 1) + nextBody + source.slice(block.close);
}

function setDefaultConfigApplicationId(source, applicationId) {
  const block = findNamedBlock(source, 'defaultConfig');
  if (!block) {
    throw new Error('withAndroidDevVariant: missing defaultConfig { } in app/build.gradle');
  }
  const body = source.slice(block.open + 1, block.close);
  if (!/\bapplicationId\s+['"][^'"]+['"]/.test(body)) {
    throw new Error('withAndroidDevVariant: missing applicationId in defaultConfig');
  }
  const nextBody = body.replace(
    /\bapplicationId\s+['"][^'"]+['"]/,
    `applicationId '${applicationId}'`,
  );
  return replaceBlockBody(source, block, nextBody);
}

/** `applicationId` is invalid on AGP 8 BuildType — strip leftover lines. */
function stripApplicationIdFromBuildType(source, buildTypeName) {
  const block = findNestedBlock(source, ['buildTypes', buildTypeName]);
  if (!block) return source;
  const body = source.slice(block.open + 1, block.close);
  const nextBody = body.replace(
    /\n[ \t]*applicationId\s+['"][^'"]+['"][ \t]*/g,
    '\n',
  );
  if (nextBody === body) return source;
  return replaceBlockBody(source, block, nextBody);
}

function ensureLineInDebug(source, alreadyPresent, line) {
  const block = findNestedBlock(source, ['buildTypes', 'debug']);
  if (!block) {
    throw new Error('withAndroidDevVariant: missing buildTypes.debug { } in app/build.gradle');
  }
  const body = source.slice(block.open + 1, block.close);
  if (alreadyPresent(body)) return source;
  return insertLineBeforeClose(source, block, line);
}

function applyAndroidDevVariantGradle(contents) {
  let next = setDefaultConfigApplicationId(contents, RELEASE_APPLICATION_ID);
  next = stripApplicationIdFromBuildType(next, 'debug');
  next = stripApplicationIdFromBuildType(next, 'release');
  const suffixRe = new RegExp(
    `applicationIdSuffix\\s+['"]\\${DEV_APPLICATION_ID_SUFFIX}['"]`,
  );
  next = ensureLineInDebug(next, (body) => suffixRe.test(body), DEBUG_ID_SUFFIX_LINE);
  next = ensureLineInDebug(
    next,
    (body) => body.includes('app_name'),
    DEBUG_APP_NAME_LINE,
  );

  const releaseBlock = findNestedBlock(next, ['buildTypes', 'release']);
  if (!releaseBlock) {
    throw new Error('withAndroidDevVariant: missing buildTypes.release { } in app/build.gradle');
  }
  const releaseBody = next.slice(releaseBlock.open + 1, releaseBlock.close);
  if (/\bapplicationId\s+['"]/.test(releaseBody)) {
    throw new Error(
      'withAndroidDevVariant: release { } must not set applicationId (AGP 8 BuildType)',
    );
  }

  const namespaceBlock = next.match(/\bnamespace\s+['"]([^'"]+)['"]/);
  if (namespaceBlock && namespaceBlock[1] !== RELEASE_APPLICATION_ID) {
    throw new Error(
      `withAndroidDevVariant: namespace must stay ${RELEASE_APPLICATION_ID} (SMS Kotlin). Got ${namespaceBlock[1]}`,
    );
  }

  return next;
}

function withAndroidDevVariant(config) {
  assertConfiguredReleasePackage(config.android?.package);
  // Finalized (not dangerous): the template copy renames `com.helloworld` to
  // the sanitized app name (WM$G → com.wmg), and only the regular
  // `withPackageGradle` step puts RELEASE_APPLICATION_ID back. A dangerous mod
  // would run before that fix and read the wrong namespace.
  return withFinalizedMod(config, [
    'android',
    async (modConfig) => {
      const gradlePath = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'build.gradle',
      );
      if (!fs.existsSync(gradlePath)) {
        throw new Error(`withAndroidDevVariant: missing ${gradlePath}`);
      }
      const original = fs.readFileSync(gradlePath, 'utf8');
      const updated = applyAndroidDevVariantGradle(original);
      if (updated !== original) {
        fs.writeFileSync(gradlePath, updated);
      }
      return modConfig;
    },
  ]);
}

module.exports = createRunOncePlugin(
  withAndroidDevVariant,
  'withAndroidDevVariant',
  '1.2.1',
);
module.exports.applyAndroidDevVariantGradle = applyAndroidDevVariantGradle;
module.exports.RELEASE_APPLICATION_ID = RELEASE_APPLICATION_ID;
module.exports.DEV_APPLICATION_ID = DEV_APPLICATION_ID;
module.exports.DEV_LAUNCHER_NAME = DEV_LAUNCHER_NAME;
module.exports.DEV_APPLICATION_ID_SUFFIX = DEV_APPLICATION_ID_SUFFIX;
