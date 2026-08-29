import type { SmsCandidate } from './types';

/**
 * Resolve an SMS Add / tray-tap id to the in-memory inbox card.
 *
 * Live alerts can post `hash:…` before inbox enrich assigns `dev:{_id}`.
 * Catch-up then lists the same SMS under the device id. Exact-id lookup
 * would show “SMS candidate not found” while the inbox card is still there.
 */
export function findSmsCandidate(
  candidates: readonly SmsCandidate[],
  fingerprint: string,
  options?: { body?: string | null },
): SmsCandidate | undefined {
  const trimmed = fingerprint.trim();
  if (!trimmed) return undefined;

  const exact = candidates.find((c) => c.fingerprint === trimmed);
  if (exact) return exact;

  const byAlias = candidates.find((c) => c.hashAlias === trimmed);
  if (byAlias) return byAlias;

  const body = options?.body?.trim();
  if (!body) return undefined;

  const byBody = candidates.filter((c) => c.body.trim() === body);
  if (byBody.length === 1) return byBody[0];
  return undefined;
}
