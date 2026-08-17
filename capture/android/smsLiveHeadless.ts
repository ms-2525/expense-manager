import {
  loadSmsParseContext,
  processLiveSms,
} from '@/application/sms';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
} from '@/domain/dates';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT } from '@/domain/money';
import { initializeLocalDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { getDataMode } from '@/storage/mode/dataMode';
import { showSmsCandidateNotification } from '@/ui/sms/notifications';
import { logSmsSyncError } from '@/ui/sms/smsSyncError';

import type { CapturedSmsMessage } from '../smsTypes';

/** Must match native `SmsLiveTaskService.TASK_NAME`. */
export const SMS_LIVE_HEADLESS_TASK = 'SmsLiveTask';

type SmsLiveTaskData = {
  body?: string;
  originatingAddress?: string | null;
  /** Epoch ms from Telephony.SmsMessage.getTimestampMillis(). */
  timestamp?: number;
};

function toCapturedMessage(data: SmsLiveTaskData): CapturedSmsMessage | null {
  const body = typeof data.body === 'string' ? data.body : '';
  if (!body.trim()) return null;
  const ts =
    typeof data.timestamp === 'number' && Number.isFinite(data.timestamp)
      ? data.timestamp
      : Date.now();
  return {
    body,
    receivedAt: new Date(ts).toISOString(),
    originatingAddress:
      typeof data.originatingAddress === 'string'
        ? data.originatingAddress
        : null,
  };
}

/**
 * Headless entry for background bank-SMS alerts.
 * Uses the same application parse path as the foreground listener;
 * tray dedupe in `showSmsCandidateNotification` prevents double alerts.
 */
export default async function smsLiveHeadlessTask(
  data: SmsLiveTaskData,
): Promise<void> {
  const message = toCapturedMessage(data ?? {});
  if (!message) return;

  try {
    const mode = (await getDataMode()) ?? 'offline';
    const { db, userId } = await initializeLocalDatabase(mode);
    const { candidate, shouldNotify } = await processLiveSms(
      db,
      userId,
      message,
    );
    if (!candidate || !shouldNotify) return;

    const [ctx, profile] = await Promise.all([
      loadSmsParseContext(db, userId),
      getUserProfile(db, userId),
    ]);

    await showSmsCandidateNotification(
      candidate,
      ctx.accounts,
      profile?.currencySymbol?.trim() || '₹',
      profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
      profile?.timeDisplayFormat ?? DEFAULT_TIME_DISPLAY_FORMAT,
      profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    );
  } catch (error) {
    logSmsSyncError('live-sms-headless', error);
  }
}
