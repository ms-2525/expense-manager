import { FULL_RESCAN_DAYS, FULL_RESCAN_MAX_MESSAGES } from '@/domain/sms';

export type SmsRescanKind = 'soft' | 'hard';

export const smsRescanScanWindowShort = `last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} bank SMS`;

export const smsRescanScanWindowLabel = `Last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} SMS`;

/** Status word on refresh / dismiss-all dialogs (coloured by SmsRescanStatusWord). */
export const smsDismissedStatusWord = 'Dismissed';

// --- Inbox row / header (not catch-up Cancel) ---

export const smsDismissLabel = 'Dismiss';

export const smsDismissAccessibilityLabel = 'Dismiss SMS candidate';

export const smsDismissAllLabel = 'Dismiss all';

export const smsDismissAllTitle = 'Dismiss all SMS candidates?';

export const smsDismissAllAccessibilityLabel = 'Dismiss all SMS candidates';

export const smsDismissAllMessage =
  'They will be removed from this inbox and stay hidden until you run Hard refresh. Hard refresh will show dismissed SMS again.';

/** Shown under Dismiss all confirm — scan window + Soft/Hard rules. */
export const smsDismissAllFootnoteIntro = `Hard refresh scans ${smsRescanScanWindowShort}.`;

/** @deprecated Use smsDismissAllMessage. */
export const smsCancelAllMessage = smsDismissAllMessage;

/** @deprecated Use smsDismissAllFootnoteIntro. */
export const smsCancelAllFootnoteIntro = smsDismissAllFootnoteIntro;

// --- Button labels (SMS Helper + SMS Inbox) ---

export const smsSoftRefreshLabel = `↻ Soft refresh (${FULL_RESCAN_DAYS}d · max ${FULL_RESCAN_MAX_MESSAGES} · dismissed stay hidden)`;

export const smsHardRefreshLabel = `↻ Hard refresh (${FULL_RESCAN_DAYS}d · max ${FULL_RESCAN_MAX_MESSAGES} · dismissed SMS will be shown again)`;

export const smsSoftRefreshAccessibilityLabel =
  'Soft refresh. Re-match keywords and accounts. Dismissed and already-added messages stay out of the inbox.';

export const smsHardRefreshAccessibilityLabel =
  'Hard refresh. Re-match keywords and accounts. Dismissed SMS will be shown again. Already-added stay out.';

export const smsRescanButtonsHint =
  'Soft refresh re-parses with your current keywords and keeps dismissed SMS hidden. Hard refresh does the same but dismissed SMS will be shown again. Already-added transactions never return.';

// --- Confirm dialog (shared) ---

export function smsRescanDialogTitle(kind: SmsRescanKind): string {
  return kind === 'soft' ? 'Soft refresh SMS inbox?' : 'Hard refresh SMS inbox?';
}

export function smsRescanConfirmLabel(kind: SmsRescanKind): string {
  return kind === 'soft' ? 'Soft refresh' : 'Hard refresh';
}

export function smsRescanCalloutTitle(kind: SmsRescanKind): string {
  return kind === 'soft'
    ? 'Re-parse with current keywords'
    : 'Rebuild list — dismissed SMS will be shown again';
}

export function smsRescanCalloutSubtitle(kind: SmsRescanKind): string {
  return kind === 'soft'
    ? 'Dismissed and already-added stay out of the inbox'
    : 'Dismissed SMS will be shown again · already-added will not';
}

export function smsRescanFootnote(kind: SmsRescanKind): string {
  return kind === 'soft'
    ? 'Same scan window as Hard refresh. Use Soft after changing keywords or account chips.'
    : 'Use Hard only when you want dismissed SMS to be shown again.';
}

/** @deprecated Prefer soft/hard labels — kept for any lingering imports. */
export const smsFullRescanAccessibilityLabel = smsHardRefreshAccessibilityLabel;
