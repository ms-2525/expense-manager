/**
 * Ensures the Android SMS plugin still emits headless native sources.
 * (android/ is gitignored — regressions here silently kill live notifications.)
 */

// CommonJS templates (Expo config-plugin side); load via require for Jest.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  smsLiveReceiverSource,
  smsLiveTaskServiceSource,
  applySmsLiveProguard,
} = require('../../../plugins/smsLiveNativeSources.js') as {
  smsLiveReceiverSource: (androidPackage: string) => string;
  smsLiveTaskServiceSource: (androidPackage: string) => string;
  applySmsLiveProguard: (contents: string, androidPackage: string) => string;
};

describe('smsLiveNativeSources', () => {
  const pkg = 'com.expensemanager.app';

  it('receiver listens for SMS_RECEIVED and starts the task service when backgrounded', () => {
    const src = smsLiveReceiverSource(pkg);
    expect(src).toContain(`package ${pkg}.sms`);
    expect(src).toContain('class SmsLiveReceiver');
    expect(src).toContain('SMS_RECEIVED_ACTION');
    expect(src).toContain('SmsLiveTaskService');
    expect(src).toContain('isAppOnForeground');
    expect(src).toContain('acquireWakeLockNow');
  });

  it('task service registers headless name SmsLiveTask with null-safe address payload', () => {
    const src = smsLiveTaskServiceSource(pkg);
    expect(src).toContain(`package ${pkg}.sms`);
    expect(src).toContain('class SmsLiveTaskService');
    expect(src).toContain('SmsLiveTask');
    expect(src).toContain('putString("body"');
    expect(src).toContain('originatingAddress');
    expect(src).toContain('putNull("originatingAddress")');
    expect(src).toContain('timestamp');
  });

  it('receiver soft-fails if the OEM blocks background startService', () => {
    const src = smsLiveReceiverSource(pkg);
    expect(src).toContain('catch (_error: Exception)');
  });

  it('keeps SmsLive classes in ProGuard so prebuild does not drop them', () => {
    const next = applySmsLiveProguard('# react-native-reanimated\n', pkg);
    expect(next).toContain(`-keep class ${pkg}.sms.** { *; }`);
    expect(next).toContain('HeadlessJsTaskService');
    expect(applySmsLiveProguard(next, pkg)).toBe(next);
  });
});
