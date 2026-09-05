/**
 * Debug APK must use a different applicationId than release so both can
 * sit on the phone. Plugin edits gitignored android/app/build.gradle.
 *
 * AGP 8: applicationId only on defaultConfig. Debug uses applicationIdSuffix.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidDevVariant.js') as {
  applyAndroidDevVariantGradle: (contents: string) => string;
  RELEASE_APPLICATION_ID: string;
  DEV_APPLICATION_ID: string;
  DEV_LAUNCHER_NAME: string;
};

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');
const RELEASE = plugin.RELEASE_APPLICATION_ID;
const DEV = plugin.DEV_APPLICATION_ID;
const RELEASE_RE = RELEASE.replace(/\./g, '\\.');

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

const SAMPLE_GRADLE = `
android {
    namespace '${RELEASE}'
    defaultConfig {
        applicationId '${RELEASE}'
        versionCode 1
        versionName "1.0.0"
    }
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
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

const BROKEN_RELEASE_APPLICATION_ID = `
android {
    namespace '${RELEASE}'
    defaultConfig {
        applicationId '${DEV}'
        versionCode 1
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
            resValue 'string', 'app_name', 'WM$G - Dev'
        }
        release {
            signingConfig signingConfigs.debug
            applicationId '${RELEASE}'
        }
    }
}
`;

describe('withAndroidDevVariant gradle transform', () => {
  it('keeps release id on defaultConfig and suffixes debug with .dev', () => {
    const out = plugin.applyAndroidDevVariantGradle(SAMPLE_GRADLE);
    expect(out).toContain(`namespace '${RELEASE}'`);
    expect(out).toMatch(
      new RegExp(`defaultConfig\\s*\\{[\\s\\S]*applicationId '${RELEASE_RE}'`),
    );
    expect(out).not.toMatch(
      new RegExp(`defaultConfig\\s*\\{[\\s\\S]*applicationId '${DEV.replace(/\./g, '\\.')}'`),
    );
    expect(out).toContain('applicationIdSuffix ".dev"');
    expect(out).toContain("resValue 'string', 'app_name', 'WM$G - Dev'");
    expect(out).toMatch(/'WM\$G - Dev'\s*\n\s*\}/);
  });

  it('does not set applicationId on release or debug buildTypes (AGP 8)', () => {
    const out = plugin.applyAndroidDevVariantGradle(SAMPLE_GRADLE);
    const release = out.match(/buildTypes\s*\{[\s\S]*release\s*\{([\s\S]*?)\n\s*\}/);
    expect(release?.[1] ?? '').not.toMatch(/\bapplicationId\s+/);
    const debug = out.match(/buildTypes\s*\{[\s\S]*debug\s*\{([\s\S]*?)\n\s*\}/);
    expect(debug?.[1] ?? '').not.toMatch(/\bapplicationId\s+'/);
    expect(out).not.toContain(`namespace '${DEV}'`);
  });

  it('repairs a previous invalid release { applicationId } insert', () => {
    const out = plugin.applyAndroidDevVariantGradle(BROKEN_RELEASE_APPLICATION_ID);
    expect(out).toMatch(
      new RegExp(`defaultConfig\\s*\\{[\\s\\S]*applicationId '${RELEASE_RE}'`),
    );
    const release = out.match(/release\s*\{([\s\S]*?)\n\s*\}/);
    expect(release?.[1] ?? '').not.toMatch(/\bapplicationId\s+/);
    expect(out).toContain('applicationIdSuffix ".dev"');
  });

  it('does not rename signingConfigs.debug or the Kotlin namespace', () => {
    const out = plugin.applyAndroidDevVariantGradle(SAMPLE_GRADLE);
    expect(out).toMatch(/signingConfigs\s*\{[\s\S]*debug\s*\{[\s\S]*storeFile/);
    expect(out.match(new RegExp(`namespace '${RELEASE_RE}'`, 'g'))).toHaveLength(1);
  });

  it('is idempotent', () => {
    const once = plugin.applyAndroidDevVariantGradle(SAMPLE_GRADLE);
    const twice = plugin.applyAndroidDevVariantGradle(once);
    expect(twice).toBe(once);
    expect(once.match(/app_name/g)).toHaveLength(1);
    expect(once.match(/applicationIdSuffix/g)).toHaveLength(1);
  });

  it('keeps $ in the launcher name (Groovy must use single quotes)', () => {
    const out = plugin.applyAndroidDevVariantGradle(SAMPLE_GRADLE);
    expect(out).toContain("'WM$G - Dev'");
    expect(out).not.toMatch(/resValue "string", "app_name"/);
  });
});

describe('withAndroidDevVariant wiring', () => {
  it('app.json registers the plugin and keeps the release package', () => {
    const appJson = JSON.parse(read('app.json')) as {
      expo: { name: string; android: { package: string }; plugins: unknown[] };
    };
    expect(appJson.expo.name).toBe('WM$G');
    expect(appJson.expo.android.package).toBe(RELEASE);
    expect(appJson.expo.plugins).toContain('./plugins/withAndroidDevVariant.js');
  });

  it('exports the IDs used by battery settings from androidDevVariantIds', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ids = require('../androidDevVariantIds.js') as {
      RELEASE_APPLICATION_ID: string;
      DEV_APPLICATION_ID: string;
      DEV_LAUNCHER_NAME: string;
      assertConfiguredReleasePackage: (configured?: string | null) => void;
    };
    expect(ids.RELEASE_APPLICATION_ID).toBe('com.wmsgmanager.app');
    expect(plugin.RELEASE_APPLICATION_ID).toBe(ids.RELEASE_APPLICATION_ID);
    expect(plugin.DEV_APPLICATION_ID).toBe(ids.DEV_APPLICATION_ID);
    expect(plugin.DEV_LAUNCHER_NAME).toBe(ids.DEV_LAUNCHER_NAME);
    expect(() =>
      ids.assertConfiguredReleasePackage(ids.RELEASE_APPLICATION_ID),
    ).not.toThrow();
    expect(() => ids.assertConfiguredReleasePackage(undefined)).not.toThrow();
    expect(() =>
      ids.assertConfiguredReleasePackage('com.example.wrong'),
    ).toThrow(/RELEASE_APPLICATION_ID/);
    expect(read('capture/android/androidPackage.ts')).toContain(
      'androidDevVariantIds',
    );
    expect(read('plugins/withAndroidSmsPermissions.js')).toContain(
      'assertConfiguredReleasePackage',
    );
    expect(read('plugins/withAndroidSmsPermissions.js')).toContain(
      'const androidPackage = RELEASE_APPLICATION_ID',
    );
  });

  it('npm android scripts launch DEV_APPLICATION_ID (Expo CLI ignores applicationIdSuffix)', () => {
    const pkg = JSON.parse(read('package.json')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.android).toBe('node scripts/run-android-dev.js');
    expect(pkg.scripts['android:device']).toBe(
      'node scripts/run-android-dev.js',
    );
    const script = read('scripts/run-android-dev.js');
    expect(script).toContain("require('../plugins/androidDevVariantIds')");
    expect(script).toContain('--app-id');
    expect(script).toContain('DEV_APPLICATION_ID');
    expect(script).toMatch(/spawn\([\s\S]*'--app-id',\s*DEV_APPLICATION_ID/);
  });
});
