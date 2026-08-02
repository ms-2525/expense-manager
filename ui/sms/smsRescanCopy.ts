import { FULL_RESCAN_DAYS, FULL_RESCAN_MAX_MESSAGES } from '@/domain/sms';

export const smsRescanScanWindowShort = `last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} bank SMS`;

export const smsRescanScanWindowLabel = `Last ${FULL_RESCAN_DAYS} days · up to ${FULL_RESCAN_MAX_MESSAGES} SMS`;

export const smsCancelAllMessage =
  'They will be removed from this inbox and stay hidden until you tap ↻ Refresh in the header.';

/** Shown under Cancel all confirm — scan window + added/cancelled rules on manual refresh. */
export const smsCancelAllFootnoteIntro = `↻ Refresh scans ${smsRescanScanWindowShort}.`;

export const smsFullRescanFootnote =
  'Opening the app rebuilds the same list automatically, without restoring cancelled items.';

export const smsFullRescanCalloutTitle = 'Rebuild your SMS inbox list';

export const smsFullRescanAccessibilityLabel =
  'Refresh SMS list. Cancelled messages will reappear.';
