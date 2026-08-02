import { FULL_RESCAN_DAYS, FULL_RESCAN_MAX_MESSAGES } from '@/domain/sms';

export type SmsRescanKind = 'soft' | 'hard';

export const smsRescanScanWindowShort = `last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} bank SMS`;

export const smsRescanScanWindowLabel = `Last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} SMS`;

export const smsCancelAllMessage =
  'They will be removed from this inbox and stay hidden until you run Hard refresh.';

/** Shown under Cancel all confirm — scan window + Soft/Hard rules. */
export const smsCancelAllFootnoteIntro = `Hard refresh scans ${smsRescanScanWindowShort}.`;

// --- Button labels (SMS Helper + SMS Inbox) ---

export const smsSoftRefreshLabel = `↻ Soft refresh (${FULL_RESCAN_DAYS}d · max ${FULL_RESCAN_MAX_MESSAGES} · Cancelled stay hidden)`;

export const smsHardRefreshLabel = `↻ Hard refresh (${FULL_RESCAN_DAYS}d · max ${FULL_RESCAN_MAX_MESSAGES} · restores Cancelled)`;

export const smsSoftRefreshAccessibilityLabel =
  'Soft refresh. Re-match keywords and accounts. Cancelled and already-added messages stay out of the inbox.';

export const smsHardRefreshAccessibilityLabel =
  'Hard refresh. Re-match keywords and accounts. Cancelled messages reappear. Already-added stay out.';

export const smsRescanButtonsHint =
  'Soft refresh re-parses with your current keywords and keeps Cancelled hidden. Hard refresh does the same but brings Cancelled back. Already-added transactions never return.';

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
    : 'Rebuild list and restore Cancelled';
}

export function smsRescanCalloutSubtitle(kind: SmsRescanKind): string {
  return kind === 'soft'
    ? 'Cancelled and already-added stay out of the inbox'
    : 'Cancelled will appear again · already-added will not';
}

export function smsRescanFootnote(kind: SmsRescanKind): string {
  return kind === 'soft'
    ? 'Same scan window as Hard refresh. Use Soft after changing keywords or account chips.'
    : 'Use Hard only when you want messages you cancelled to show again.';
}

/** @deprecated Prefer soft/hard labels — kept for any lingering imports. */
export const smsFullRescanAccessibilityLabel = smsHardRefreshAccessibilityLabel;
