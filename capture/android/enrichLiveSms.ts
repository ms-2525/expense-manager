import type { CapturedSmsMessage } from '../smsTypes';
import { readDeviceSmsInbox } from './smsInbox';

/** How far back to search the inbox after a live SMS (listener has no row id). */
const LIVE_ENRICH_LOOKBACK_MS = 5 * 60 * 1000;

/**
 * Match a live listener payload to the Android inbox row so fingerprints use
 * `dev:{_id}` (same as catch-up / Full Rescan).
 */
export async function enrichLiveSmsFromInbox(
  message: CapturedSmsMessage,
): Promise<CapturedSmsMessage> {
  if (message.deviceSmsId) {
    return message;
  }

  try {
    const recent = await readDeviceSmsInbox({
      minDateMs: Date.now() - LIVE_ENRICH_LOOKBACK_MS,
      maxCount: 30,
    });
    const body = message.body.trim();
    const address = message.originatingAddress?.trim() ?? null;

    const matches = recent.filter((row) => {
      if (row.body.trim() !== body) return false;
      if (address && row.originatingAddress?.trim() !== address) return false;
      return Boolean(row.deviceSmsId);
    });

    if (matches.length === 0) {
      return message;
    }

    matches.sort(
      (a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
    );
    const best = matches[0]!;
    return {
      ...message,
      receivedAt: best.receivedAt,
      deviceSmsId: best.deviceSmsId,
      originatingAddress: best.originatingAddress ?? message.originatingAddress,
    };
  } catch {
    return message;
  }
}
