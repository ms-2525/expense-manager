import { subDays } from 'date-fns';

import { enrichLiveSmsFromInbox } from '@/capture/android/enrichLiveSms';
import { readDeviceSmsInbox } from '@/capture/android/smsInbox';
import type { CapturedSmsMessage } from '@/capture/smsTypes';
import {
  advanceSyncWatermark,
  buildSmsFingerprint,
  buildSmsHashFingerprint,
  FULL_RESCAN_DAYS,
  FULL_RESCAN_MAX_MESSAGES,
  type SmsCandidate,
} from '@/domain/sms';
import type { AppDatabase } from '@/storage/local/db';
import {
  clearCancelledSmsFingerprints,
  getSmsHelperSettings,
  getSmsSyncState,
  migrateSmsFingerprintState,
  updateSmsSyncWatermark,
} from '@/storage/local';
import { shouldNotifyLiveSms } from '@/domain/sms/featureGates';
import { parseCapturedMessages, selectMessagesForFullRescan } from './candidatePipeline';
import { loadSmsParseContext } from './parseContext';

function maxReceivedAt(messages: readonly CapturedSmsMessage[]): string | null {
  if (messages.length === 0) return null;
  return messages.reduce((max, m) =>
    new Date(m.receivedAt) > new Date(max) ? m.receivedAt : max,
  messages[0]!.receivedAt);
}

async function stampWatermark(
  db: AppDatabase,
  userId: string,
  messages: readonly CapturedSmsMessage[],
  current: string | null,
): Promise<void> {
  const latest = maxReceivedAt(messages);
  if (!latest) return;
  await updateSmsSyncWatermark(
    db,
    userId,
    advanceSyncWatermark(current, latest),
  );
}

type RebuildResult = {
  candidates: SmsCandidate[];
  messages: CapturedSmsMessage[];
  lastSmsSyncAt: string | null;
};

/** One device read — last 90 days ∩ max 100 SMS, honouring cancelled/added (PRD §12.3). */
async function rebuildPendingInbox(
  db: AppDatabase,
  userId: string,
): Promise<RebuildResult> {
  const settings = await getSmsHelperSettings(db, userId);
  if (!settings?.parsingEnabled) {
    const sync = await getSmsSyncState(db, userId);
    return {
      candidates: [],
      messages: [],
      lastSmsSyncAt: sync?.lastSmsSyncAt ?? null,
    };
  }

  const [sync, ctx] = await Promise.all([
    getSmsSyncState(db, userId),
    loadSmsParseContext(db, userId),
  ]);
  // Native date filter + cap — avoids reading 500 then trimming (slow devices).
  const all = await readDeviceSmsInbox({
    maxCount: FULL_RESCAN_MAX_MESSAGES,
    minDateMs: subDays(new Date(), FULL_RESCAN_DAYS).getTime(),
  });
  const messages = selectMessagesForFullRescan(all);
  const candidates = parseCapturedMessages(messages, ctx);
  return {
    candidates,
    messages,
    lastSmsSyncAt: sync?.lastSmsSyncAt ?? null,
  };
}

/** Foreground / permission grant — rebuild inbox; stamp last sync from scan window. */
export async function runCatchUpSync(
  db: AppDatabase,
  userId: string,
): Promise<SmsCandidate[]> {
  const { candidates, messages, lastSmsSyncAt } = await rebuildPendingInbox(
    db,
    userId,
  );
  await stampWatermark(db, userId, messages, lastSmsSyncAt);
  return candidates;
}

/** Manual refresh — clear cancelled fingerprints, then same rebuild as catch-up. */
export async function runFullRescan(
  db: AppDatabase,
  userId: string,
): Promise<SmsCandidate[]> {
  await clearCancelledSmsFingerprints(db, userId);
  const { candidates, messages, lastSmsSyncAt } = await rebuildPendingInbox(
    db,
    userId,
  );
  await stampWatermark(db, userId, messages, lastSmsSyncAt);
  return candidates;
}

/** Live listener — parse one SMS, bump last sync; no full inbox scan. */
export async function processLiveSms(
  db: AppDatabase,
  userId: string,
  message: CapturedSmsMessage,
): Promise<{ candidate: SmsCandidate | null; shouldNotify: boolean }> {
  const settings = await getSmsHelperSettings(db, userId);
  if (!settings?.parsingEnabled) {
    return { candidate: null, shouldNotify: false };
  }

  const enriched = await enrichLiveSmsFromInbox(message);
  if (enriched.deviceSmsId && !message.deviceSmsId) {
    const hashFp = buildSmsHashFingerprint({
      body: message.body,
      receivedAt: message.receivedAt,
      originatingAddress: message.originatingAddress,
    });
    const devFp = buildSmsFingerprint(enriched);
    await migrateSmsFingerprintState(db, userId, hashFp, devFp);
  }
  const ctx = await loadSmsParseContext(db, userId);
  const [candidate] = parseCapturedMessages([enriched], ctx);
  const sync = await getSmsSyncState(db, userId);
  await updateSmsSyncWatermark(
    db,
    userId,
    advanceSyncWatermark(sync?.lastSmsSyncAt ?? null, enriched.receivedAt),
  );
  return {
    candidate: candidate ?? null,
    shouldNotify: shouldNotifyLiveSms(settings, candidate),
  };
}
