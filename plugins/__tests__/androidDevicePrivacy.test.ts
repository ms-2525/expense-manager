/**
 * Auto Backup off + overlay stripped from release; debug keeps overlay.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidDevicePrivacy.js') as {
  OVERLAY_PERMISSION: string;
  stripMainOverlayPermission: (manifest: AndroidManifest) => AndroidManifest;
  applyBackupDisabled: (manifest: AndroidManifest) => AndroidManifest;
  ensureDebugOverlayPermissionXml: (contents: string) => string;
  RELEASE_OVERLAY_BLOCK_XML: string;
};

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');

type PermItem = { $: Record<string, string> };
type AndroidManifest = {
  manifest: {
    'uses-permission'?: PermItem[];
    'uses-permission-sdk-23'?: PermItem[];
    application: Array<{ $: Record<string, string> }>;
  };
};

function sampleManifest(): AndroidManifest {
  return {
    manifest: {
      'uses-permission': [
        { $: { 'android:name': 'android.permission.INTERNET' } },
        { $: { 'android:name': plugin.OVERLAY_PERMISSION } },
        { $: { 'android:name': 'android.permission.READ_SMS' } },
      ],
      application: [
        {
          $: {
            'android:name': '.MainApplication',
            'android:allowBackup': 'true',
          },
        },
      ],
    },
  };
}

describe('withAndroidDevicePrivacy', () => {
  it('strips SYSTEM_ALERT_WINDOW from the main manifest and keeps SMS', () => {
    const out = plugin.stripMainOverlayPermission(sampleManifest());
    const names = (out.manifest['uses-permission'] ?? []).map(
      (p) => p.$['android:name'],
    );
    expect(names).not.toContain(plugin.OVERLAY_PERMISSION);
    expect(names).toContain('android.permission.READ_SMS');
    expect(names).toContain('android.permission.INTERNET');
  });

  it('sets allowBackup false and points at extraction rule XMLs', () => {
    const out = plugin.applyBackupDisabled(sampleManifest());
    const app = out.manifest.application[0].$;
    expect(app['android:allowBackup']).toBe('false');
    expect(app['android:fullBackupContent']).toBe('@xml/backup_rules');
    expect(app['android:dataExtractionRules']).toBe(
      '@xml/data_extraction_rules',
    );
  });

  it('adds overlay permission to debug XML when missing; leaves it when present', () => {
    const bare = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:usesCleartextTraffic="true" />
</manifest>
`;
    const added = plugin.ensureDebugOverlayPermissionXml(bare);
    expect(added).toContain(plugin.OVERLAY_PERMISSION);
    expect(plugin.ensureDebugOverlayPermissionXml(added)).toBe(added);
  });

  it('release overlay block uses tools:node=remove', () => {
    expect(plugin.RELEASE_OVERLAY_BLOCK_XML).toContain(
      'tools:node="remove"',
    );
    expect(plugin.RELEASE_OVERLAY_BLOCK_XML).toContain(
      plugin.OVERLAY_PERMISSION,
    );
  });

  it('app.json disables Auto Backup, blocks the mic, and wires the plugin', () => {
    const appJson = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'),
    ) as {
      expo: {
        android: { allowBackup?: boolean };
        plugins: unknown[];
      };
    };
    expect(appJson.expo.android.allowBackup).toBe(false);
    expect(appJson.expo.plugins).toContain(
      './plugins/withAndroidDevicePrivacy.js',
    );

    const imagePicker = appJson.expo.plugins.find(
      (p) => Array.isArray(p) && p[0] === 'expo-image-picker',
    ) as [string, { microphonePermission?: boolean | string }] | undefined;
    expect(imagePicker).toBeDefined();
    expect(imagePicker![1].microphonePermission).toBe(false);
  });
});
