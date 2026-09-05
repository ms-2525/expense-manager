/**
 * Release APKs must use a unique keystore, not RN's debug cert.
 * Plugin edits gitignored android/app/build.gradle from credentials.json.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidReleaseSigning.js') as {
  applyAndroidReleaseSigningGradle: (
    contents: string,
    creds: {
      keystorePath: string;
      keystorePassword: string;
      keyAlias: string;
      keyPassword: string;
    },
  ) => string;
};

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

const SAMPLE = `
android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}
`;

const CREDS = {
  keystorePath: 'credentials/wmsg-release.keystore',
  keystorePassword: 'store-pass-test',
  keyAlias: 'wmsg-release',
  keyPassword: 'key-pass-test',
};

describe('withAndroidReleaseSigning gradle transform', () => {
  it('adds signingConfigs.release and points the release build at it', () => {
    const out = plugin.applyAndroidReleaseSigningGradle(SAMPLE, CREDS);
    expect(out).toContain('signingConfigs.release');
    expect(out).toContain('storeFile file("${projectRoot}/credentials/wmsg-release.keystore")');
    expect(out).toContain("keyAlias 'wmsg-release'");
    expect(out).toMatch(
      /buildTypes\s*\{[\s\S]*release\s*\{[\s\S]*signingConfig signingConfigs\.release/,
    );
    const release = out.match(/buildTypes\s*\{[\s\S]*release\s*\{([\s\S]*?)\n\s*\}/);
    expect(release?.[1] ?? '').not.toMatch(/signingConfigs\.debug/);
    expect(out).toMatch(
      /buildTypes\s*\{[\s\S]*debug\s*\{[\s\S]*signingConfig signingConfigs\.debug/,
    );
    expect(out).toMatch(
      /signingConfigs\s*\{[\s\S]*release\s*\{[\s\S]*storeFile/,
    );
    expect(release?.[1] ?? '').not.toContain('storeFile');
    expect(out).toContain('minifyEnabled false');
  });

  it('is idempotent', () => {
    const once = plugin.applyAndroidReleaseSigningGradle(SAMPLE, CREDS);
    const twice = plugin.applyAndroidReleaseSigningGradle(once, CREDS);
    expect(twice).toBe(once);
  });

  it('rejects a keystore path that could escape the project', () => {
    expect(() =>
      plugin.applyAndroidReleaseSigningGradle(SAMPLE, {
        ...CREDS,
        keystorePath: '../other.keystore',
      }),
    ).toThrow(/relative path/);
  });
});

describe('withAndroidReleaseSigning wiring', () => {
  it('app.json registers the plugin after the dev-variant plugin', () => {
    const appJson = JSON.parse(read('app.json')) as { expo: { plugins: unknown[] } };
    expect(appJson.expo.plugins).toContain('./plugins/withAndroidReleaseSigning.js');
    const plugins = appJson.expo.plugins.map((p) =>
      typeof p === 'string' ? p : Array.isArray(p) ? p[0] : '',
    );
    expect(plugins.indexOf('./plugins/withAndroidDevVariant.js')).toBeLessThan(
      plugins.indexOf('./plugins/withAndroidReleaseSigning.js'),
    );
  });

  it('gitignore keeps the keystore and credentials.json out of git', () => {
    const ignore = read('.gitignore');
    expect(ignore).toContain('credentials.json');
    expect(ignore).toContain('*.keystore');
  });
});
