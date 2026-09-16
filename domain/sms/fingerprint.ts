import type { RawSmsMessage } from './types';
import type { SmsFingerprintState } from './types';

/** Deterministic string hash (djb2) — must match `SmsLiveReceiver` Kotlin. */
export function djb2Hex(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Tray id key shared with native live SMS posts (`sms-candidate:bodyhash:{hex}`). */
export function smsLiveTrayBodyHash(body: string): string {
  return djb2Hex(body.trim());
}

/**
 * Hash-only SMS identity — `hash:{djb2(address|body)}`.
 * Used before inbox enrich on the live path and as the alias for `dev:{_id}`.
 * PRD-sms §12.2.4 / §13.
 */
export function buildSmsHashFingerprint(message: RawSmsMessage): string {
  const address = message.originatingAddress?.trim() ?? '';
  const normalized = `${address}|${message.body.trim()}`;
  return `hash:${djb2Hex(normalized)}`;
}

/**
 * Stable SMS identity — `dev:{_id}` when inbox row id is known, else hash alias.
 * PRD-sms §12.2.4 / §13.
 */
export function buildSmsFingerprint(message: RawSmsMessage): string {
  if (message.deviceSmsId) {
    return `dev:${message.deviceSmsId}`;
  }
  return buildSmsHashFingerprint(message);
}

/**
 * Pre-enrich hash fingerprint for a message that already has `deviceSmsId`.
 * Returns null when no device id (hash is already the primary key).
 */
export function smsFingerprintHashAlias(message: RawSmsMessage): string | null {
  if (!message.deviceSmsId) return null;
  return buildSmsHashFingerprint(message);
}

/**
 * Resolve Cancel/Added when migrating `hash:…` → `dev:…`.
 * `added` wins over `cancelled`; prefer the destination row’s transaction id.
 */
export function mergeMigratedFingerprintState(
  from: { state: SmsFingerprintState; transactionId: string | null },
  to: { state: SmsFingerprintState; transactionId: string | null } | null,
): { state: SmsFingerprintState; transactionId: string | null } {
  if (!to) {
    return { state: from.state, transactionId: from.transactionId };
  }
  if (from.state === 'added' || to.state === 'added') {
    return {
      state: 'added',
      transactionId:
        (to.state === 'added' ? to.transactionId : null) ??
        (from.state === 'added' ? from.transactionId : null),
    };
  }
  return { state: 'cancelled', transactionId: null };
}

/** Resolve Cancel/Added state — dev id first, then hash alias from live enrich race. */
export function fingerprintStateForMessage(
  message: RawSmsMessage,
  fingerprintStates: Readonly<Record<string, SmsFingerprintState>>,
): SmsFingerprintState | undefined {
  const primary = buildSmsFingerprint(message);
  const primaryState = fingerprintStates[primary];
  if (primaryState) return primaryState;
  const alias = smsFingerprintHashAlias(message);
  if (alias) return fingerprintStates[alias];
  return undefined;
}
