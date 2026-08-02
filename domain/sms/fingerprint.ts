import type { RawSmsMessage } from './types';

/** Deterministic string hash (djb2) for fingerprint fallback. */
function djb2Hash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Stable SMS identity — device id when available, else hash(body + receivedAt).
 * PRD-sms §12.2.4 / §13.
 */
export function buildSmsFingerprint(message: RawSmsMessage): string {
  if (message.deviceSmsId) {
    return `dev:${message.deviceSmsId}`;
  }
  const address = message.originatingAddress?.trim() ?? '';
  const normalized = `${address}|${message.body.trim()}`;
  return `hash:${djb2Hash(normalized)}`;
}
