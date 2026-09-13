/**
 * Lock the live-SMS headless task name across JS entry + headless runner +
 * native Kotlin templates. A rename in one place without the others silently
 * kills background tray alerts.
 */

import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  smsLiveReceiverSource,
  smsLiveTaskServiceSource,
} = require('../../../plugins/smsLiveNativeSources.js') as {
  smsLiveReceiverSource: (androidPackage: string) => string;
  smsLiveTaskServiceSource: (androidPackage: string) => string;
};

const TASK = 'SmsLiveTask';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { RELEASE_APPLICATION_ID } = require('../../../plugins/androidDevVariantIds.js') as {
  RELEASE_APPLICATION_ID: string;
};
const PKG = RELEASE_APPLICATION_ID;
const ROOT = path.join(__dirname, '../../..');

describe('live SMS headless chain', () => {
  it('keeps the same task name in index.js, headless module, and Kotlin service', () => {
    const indexJs = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
    const headless = fs.readFileSync(
      path.join(ROOT, 'capture/android/smsLiveHeadless.ts'),
      'utf8',
    );
    const serviceTpl = smsLiveTaskServiceSource(PKG);
    const receiverTpl = smsLiveReceiverSource(PKG);

    expect(indexJs).toContain('registerHeadlessTask');
    expect(indexJs).toContain('SMS_LIVE_HEADLESS_TASK');
    expect(headless).toContain(`SMS_LIVE_HEADLESS_TASK = '${TASK}'`);
    expect(serviceTpl).toContain(`const val TASK_NAME = "${TASK}"`);
    expect(receiverTpl).toContain('SmsLiveReceiver');
    expect(receiverTpl).toContain('SmsLiveTaskService');
    expect(receiverTpl).toContain('SMS_RECEIVED_ACTION');
    expect(receiverTpl).toContain('startForegroundService');
    expect(receiverTpl).toContain('isJsListenerAlive');
    expect(receiverTpl).toContain('sms_js_liveness');
    expect(receiverTpl).toContain('acquireWakeLockNow');
    expect(receiverTpl).not.toContain('isUiInteractive');
    expect(serviceTpl).toContain('startForeground');
    expect(serviceTpl).toContain('FOREGROUND_SERVICE_TYPE_SHORT_SERVICE');
  });

  it('package.json boots through index.js so the headless task registers first', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    ) as { main?: string };
    expect(pkg.main).toBe('index.js');
  });
});
