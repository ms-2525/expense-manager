/**
 * Ensures the Android SMS plugin still emits a receiver that posts the tray
 * item itself. (android/ is gitignored — regressions here silently kill live
 * notifications.)
 */

// CommonJS templates (Expo config-plugin side); load via require for Jest.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  smsLiveReceiverSource,
  applySmsLiveProguard,
  SMS_LIVE_NATIVE_CONFIG_FILENAME,
  SMS_LIVE_CHANNEL_ID,
} = require('../../../plugins/smsLiveNativeSources.js') as {
  smsLiveReceiverSource: (androidPackage: string) => string;
  applySmsLiveProguard: (contents: string, androidPackage: string) => string;
  SMS_LIVE_NATIVE_CONFIG_FILENAME: string;
  SMS_LIVE_CHANNEL_ID: string;
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { RELEASE_APPLICATION_ID } = require('../../../plugins/androidDevVariantIds.js') as {
  RELEASE_APPLICATION_ID: string;
};

describe('smsLiveNativeSources', () => {
  const pkg = RELEASE_APPLICATION_ID;

  it('receiver listens for SMS_RECEIVED and posts the tray when JS is not alive', () => {
    const src = smsLiveReceiverSource(pkg);
    expect(src).toContain(`package ${pkg}.sms`);
    expect(src).toContain('class SmsLiveReceiver');
    expect(src).toContain('SMS_RECEIVED_ACTION');
    expect(src).toContain('isJsListenerAlive');
    expect(src).toContain('sms_js_liveness');
    expect(src).toContain('4000L');
    expect(src).toContain(SMS_LIVE_NATIVE_CONFIG_FILENAME);
    expect(src).toContain('NotificationManagerCompat');
    expect(src).toContain(SMS_LIVE_CHANNEL_ID);
    expect(src).toContain('sms-candidate:bodyhash:');
    expect(src).toContain('expensemanager:///sms-live-tap');
    // Word boundaries must mirror domain/sms/keywordGate.ts WORD_CHAR (ASCII).
    expect(src).toContain("(ch in 'a'..'z')");
    expect(src).not.toContain('isLetterOrDigit');
    expect(src).not.toContain('startForegroundService');
    expect(src).not.toContain('HeadlessJsTaskService');
    expect(src).not.toContain('SmsLiveTaskService');
    expect(src).not.toContain('isUiInteractive');
    expect(src).not.toContain('IMPORTANCE_FOREGROUND');
  });

  it('amount token uses the same bounded pattern as domain extractAmount', () => {
    const { AMOUNT_TOKEN_PATTERN: pattern } = require('../../../plugins/smsLiveNativeSources.js') as {
      AMOUNT_TOKEN_PATTERN: string;
    };
    const src = smsLiveReceiverSource(pkg);
    const escaped = pattern.replace(/\\/g, '\\\\');
    expect(src).toContain(`Regex("${escaped}")`);
    expect(src).toContain('groupValues.getOrNull(1)');
    expect(pattern).toContain('(?:^|[^\\d])');

    const samples: Array<[string, string]> = [
      ['Rs 1651.75 from a/c', '1651.75'],
      ['INR 3000.00 has been debited', '3000.00'],
      ['INR 500.00', '500.00'],
      ['INR 1,250.00 debited', '1,250.00'],
      ['INR 1,25,000.00 debited', '1,25,000.00'],
      ['INR 100 credited', '100'],
    ];
    for (const [window, token] of samples) {
      const match = new RegExp(pattern).exec(window);
      expect(match?.[1]).toBe(token);
    }
  });

  it('builds the tray line as amount, payee, date, and time', () => {
    const src = smsLiveReceiverSource(pkg);
    expect(src).toContain('joinToString(" | ")');
    expect(src).toContain('quietPayeeName');
    expect(src).toContain('extractTrayWhen');
    expect(src).toContain('TIME_TAIL');
  });

  it('keeps SmsLive classes in ProGuard so prebuild does not drop them', () => {
    const next = applySmsLiveProguard('# react-native-reanimated\n', pkg);
    expect(next).toContain(`-keep class ${pkg}.sms.** { *; }`);
    expect(next).not.toContain('HeadlessJsTaskService');
    expect(applySmsLiveProguard(next, pkg)).toBe(next);
  });
});
