/**
 * Lock the native live-SMS tray path: receiver posts immediately, no headless JS.
 */

import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { smsLiveReceiverSource } = require('../../../plugins/smsLiveNativeSources.js') as {
  smsLiveReceiverSource: (androidPackage: string) => string;
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { RELEASE_APPLICATION_ID } = require('../../../plugins/androidDevVariantIds.js') as {
  RELEASE_APPLICATION_ID: string;
};

const PKG = RELEASE_APPLICATION_ID;
const ROOT = path.join(__dirname, '../../..');

describe('live SMS native tray chain', () => {
  it('does not register a headless JS task', () => {
    const indexJs = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
    expect(indexJs).not.toContain('registerHeadlessTask');
    expect(
      fs.existsSync(path.join(ROOT, 'capture/android/smsLiveHeadless.ts')),
    ).toBe(false);
  });

  it('receiver posts NotificationCompat and never starts a service', () => {
    const src = smsLiveReceiverSource(PKG);
    expect(src).toContain('class SmsLiveReceiver');
    expect(src).toContain('NotificationManagerCompat');
    expect(src).toContain('SMS_RECEIVED_ACTION');
    expect(src).not.toContain('startForegroundService');
    expect(src).not.toContain('SmsLiveTaskService');
  });

  it('package.json still boots through index.js', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    ) as { main?: string };
    expect(pkg.main).toBe('index.js');
  });
});
