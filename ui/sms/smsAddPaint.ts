/**
 * SMS Add screen paint: wait for the in-memory inbox before declaring miss.
 * Candidates are not stored in SQLite — only catch-up / live prepend fills them.
 * Tray tap may still be `hash:…` after catch-up listed `dev:{_id}` — callers
 * must resolve via `findSmsCandidate`, and wait while a refresh is in flight.
 */
export type SmsAddPaint = 'not-sms' | 'waiting-inbox' | 'missing' | 'ready';

export function resolveSmsAddPaint(input: {
  isSmsAdd: boolean;
  hasCandidate: boolean;
  inboxReady: boolean;
  inboxRefreshing?: boolean;
}): SmsAddPaint {
  if (!input.isSmsAdd) return 'not-sms';
  if (input.hasCandidate) return 'ready';
  if (!input.inboxReady || input.inboxRefreshing) return 'waiting-inbox';
  return 'missing';
}
