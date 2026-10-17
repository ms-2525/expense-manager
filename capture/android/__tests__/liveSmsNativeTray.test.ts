/**
 * Lock the native live-SMS tray path: receiver posts immediately, no headless JS.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { smsLiveReceiverSource, writeSmsLiveNativeSources } = require('../../../plugins/smsLiveNativeSources.js') as {
  smsLiveReceiverSource: (androidPackage: string) => string;
  writeSmsLiveNativeSources: (projectRoot: string, androidPackage: string) => void;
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

  it('never hands live notification delivery to JavaScript or app visibility', () => {
    const src = smsLiveReceiverSource(PKG);
    expect(/isJsListenerAlive|sms_js_liveness|JS_LIVENESS/.test(src)).toBe(false);
    expect(/isUiInteractive|IMPORTANCE_FOREGROUND|isVisible/.test(src)).toBe(false);
  });

  it('JavaScript retains permission and tap handling without a second SMS poster', () => {
    const src = fs.readFileSync(path.join(ROOT, 'ui/sms/notifications.ts'), 'utf8');
    expect(src).toContain('ensureSmsNotificationSetup');
    expect(src).toContain('consumeColdStartSmsNotificationTap');
    expect(src.includes('scheduleNotificationAsync')).toBe(false);
  });

  it('the SMS provider updates the inbox without heartbeats or notification posting', () => {
    const src = fs.readFileSync(path.join(ROOT, 'ui/sms/SmsProvider.tsx'), 'utf8');
    expect(src).toContain('processLiveSms');
    expect(src).toContain('subscribeToIncomingSms');
    expect(/SmsJsLiveness|showSmsCandidateNotification/.test(src)).toBe(false);
  });

  it('prebuild replaces stale receiver code with the sole Android poster', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sms-native-source-'));
    try {
      const sourceDir = path.join(root, 'android/app/src/main/java', ...PKG.split('.'), 'sms');
      fs.mkdirSync(sourceDir, { recursive: true });
      const receiver = path.join(sourceDir, 'SmsLiveReceiver.kt');
      fs.writeFileSync(receiver, 'old receiver with JS heartbeat gating');
      writeSmsLiveNativeSources(root, PKG);
      expect(fs.readFileSync(receiver, 'utf8')).toBe(smsLiveReceiverSource(PKG));
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  });

  it('package.json still boots through index.js', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    ) as { main?: string };
    expect(pkg.main).toBe('index.js');
  });
});
