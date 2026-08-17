/**
 * SMS Add screen paint: wait for the in-memory inbox before declaring miss.
 * Candidates are not stored in SQLite — only catch-up / live prepend fills them.
 */
export type SmsAddPaint = 'not-sms' | 'waiting-inbox' | 'missing' | 'ready';

export function resolveSmsAddPaint(input: {
  isSmsAdd: boolean;
  hasCandidate: boolean;
  inboxReady: boolean;
}): SmsAddPaint {
  if (!input.isSmsAdd) return 'not-sms';
  if (input.hasCandidate) return 'ready';
  if (!input.inboxReady) return 'waiting-inbox';
  return 'missing';
}
