import {
  resolveSmsInboxEmptyKind,
  smsInboxEmptyChrome,
  SMS_INBOX_OPEN_SETTINGS_LABEL,
  SMS_INBOX_SCAN_INBOX_LABEL,
} from '@/ui/sms/smsInboxEmptyPaint';

describe('resolveSmsInboxEmptyKind', () => {
  it('is no-candidates when permission is granted and the list is idle', () => {
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'granted',
        parsingEnabled: true,
        syncing: false,
      }),
    ).toBe('no-candidates');
  });

  it('is sync-failed when the first scan throws — not No candidates', () => {
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'granted',
        parsingEnabled: true,
        syncing: false,
        syncError: 'disk',
      }),
    ).toBe('sync-failed');
  });

  it('is scanning while a refresh is in flight', () => {
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'granted',
        parsingEnabled: true,
        syncing: true,
      }),
    ).toBe('scanning');
  });

  it('is denied when OS permission is missing', () => {
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'denied',
        parsingEnabled: true,
        syncing: false,
      }),
    ).toBe('denied');
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'unavailable',
        parsingEnabled: true,
        syncing: false,
      }),
    ).toBe('denied');
  });

  it('is parsing-off when parsing is toggled off', () => {
    expect(
      resolveSmsInboxEmptyKind({
        permissionStatus: 'granted',
        parsingEnabled: false,
        syncing: false,
      }),
    ).toBe('parsing-off');
  });
});

describe('smsInboxEmptyChrome', () => {
  it('puts Scan inbox on the empty granted list', () => {
    const chrome = smsInboxEmptyChrome('no-candidates');
    expect(chrome.action).toBe('scan');
    expect(chrome.actionLabel).toBe(SMS_INBOX_SCAN_INBOX_LABEL);
  });

  it('puts Try again on a failed first scan (not No candidates)', () => {
    const chrome = smsInboxEmptyChrome('sync-failed');
    expect(chrome.action).toBe('retry');
    expect(chrome.actionLabel).toBe('Try again');
    expect(chrome.title).not.toMatch(/no sms candidates/i);
  });

  it('puts Open settings on the denied card (not a small callout)', () => {
    const chrome = smsInboxEmptyChrome('denied');
    expect(chrome.action).toBe('openSettings');
    expect(chrome.actionLabel).toBe(SMS_INBOX_OPEN_SETTINGS_LABEL);
  });

  it('has no CTA while scanning or when parsing is off', () => {
    expect(smsInboxEmptyChrome('scanning').action).toBeNull();
    expect(smsInboxEmptyChrome('parsing-off').action).toBeNull();
  });
});
