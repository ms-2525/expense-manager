/**
 * SMS inbox empty chrome — one EmptyState, not a second permission strip.
 * Scan / Open settings labels stay here so the route cannot drift.
 */

export type SmsInboxEmptyKind =
  | 'scanning'
  | 'no-candidates'
  | 'denied'
  | 'parsing-off'
  | 'checking';

export type SmsInboxEmptyAction = 'scan' | 'openSettings';

export type SmsInboxEmptyChrome = {
  kind: SmsInboxEmptyKind;
  icon:
    | 'mail-outline'
    | 'lock-closed-outline'
    | 'cellular-outline'
    | 'chatbubble-ellipses-outline';
  title: string;
  body: string;
  action: SmsInboxEmptyAction | null;
  actionLabel: string | null;
};

export const SMS_INBOX_SCAN_INBOX_LABEL = 'Scan inbox';

export const SMS_INBOX_OPEN_SETTINGS_LABEL = 'Open settings';

export function resolveSmsInboxEmptyKind(input: {
  permissionStatus: 'unavailable' | 'unknown' | 'granted' | 'denied';
  parsingEnabled: boolean;
  syncing: boolean;
}): SmsInboxEmptyKind {
  if (input.permissionStatus === 'granted' && input.parsingEnabled) {
    return input.syncing ? 'scanning' : 'no-candidates';
  }
  if (
    input.permissionStatus === 'denied' ||
    input.permissionStatus === 'unavailable'
  ) {
    return 'denied';
  }
  if (input.permissionStatus === 'granted' && !input.parsingEnabled) {
    return 'parsing-off';
  }
  return 'checking';
}

export function smsInboxEmptyChrome(
  kind: SmsInboxEmptyKind,
): SmsInboxEmptyChrome {
  switch (kind) {
    case 'scanning':
      return {
        kind,
        icon: 'mail-outline',
        title: 'Scanning SMS…',
        body: 'Reading recent bank messages on this device.',
        action: null,
        actionLabel: null,
      };
    case 'no-candidates':
      return {
        kind,
        icon: 'mail-outline',
        title: 'No SMS candidates',
        body: 'Scan your inbox for bank messages. They must match your keyword filters.',
        action: 'scan',
        actionLabel: SMS_INBOX_SCAN_INBOX_LABEL,
      };
    case 'denied':
      return {
        kind,
        icon: 'lock-closed-outline',
        title: 'SMS permission needed',
        body: 'SMS permission is needed to read bank messages on this device.',
        action: 'openSettings',
        actionLabel: SMS_INBOX_OPEN_SETTINGS_LABEL,
      };
    case 'parsing-off':
      return {
        kind,
        icon: 'cellular-outline',
        title: 'SMS parsing is off',
        body: 'Turn on SMS parsing in SMS Helper settings to scan bank messages on this device.',
        action: null,
        actionLabel: null,
      };
    case 'checking':
      return {
        kind,
        icon: 'chatbubble-ellipses-outline',
        title: 'Checking SMS permission',
        body: 'One moment…',
        action: null,
        actionLabel: null,
      };
  }
}
