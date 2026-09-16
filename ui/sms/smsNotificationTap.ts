/**
 * SMS tray tap → Add transaction.
 *
 * The OS can deliver the tap before Expo Router / SMS inbox are ready.
 * Remember the id immediately; only open Add once the UI is hot.
 * Do not navigate from the listener/consume callbacks themselves.
 */

export type SmsAddHrefOptions = {
  accountId?: string;
  transfer?: boolean;
};

export type SmsNotificationTapOpenGate = {
  fingerprint: string | null;
  userId: string | null | undefined;
  featureAvailable: boolean;
  inboxReady: boolean;
  /** Inbox already has this SMS (hash alias / body count as a hit). */
  candidateFound?: boolean;
  /** Catch-up / rescan in flight — list may still be missing a live SMS. */
  inboxRefreshing?: boolean;
};

let pendingFingerprint: string | null = null;
let pendingBody: string | null = null;
let lastTakenFingerprint: string | null = null;
let lastTakenBody: string | null = null;

const tapRememberedListeners = new Set<() => void>();

export function subscribeSmsNotificationTapRemembered(
  listener: () => void,
): () => void {
  tapRememberedListeners.add(listener);
  return () => {
    tapRememberedListeners.delete(listener);
  };
}

function emitSmsNotificationTapRemembered(): void {
  tapRememberedListeners.forEach((listener) => listener());
}

export function buildSmsAddHref(
  fingerprint: string,
  options?: SmsAddHrefOptions,
): string {
  const params = new URLSearchParams({ smsFingerprint: fingerprint });
  if (options?.accountId) {
    params.set('accountId', options.accountId);
  }
  if (options?.transfer) {
    params.set('smsTransfer', '1');
  }
  return `/transactions/new?${params.toString()}`;
}

export function rememberSmsNotificationTap(
  fingerprint: string,
  body?: string | null,
): void {
  const trimmed = fingerprint.trim();
  if (!trimmed) return;
  if (pendingFingerprint !== trimmed) {
    pendingBody = null;
  }
  pendingFingerprint = trimmed;
  if (body !== undefined) {
    const trimmedBody = typeof body === 'string' ? body.trim() : '';
    pendingBody = trimmedBody.length > 0 ? trimmedBody : null;
  }
  emitSmsNotificationTapRemembered();
}

export function peekSmsNotificationTap(): string | null {
  return pendingFingerprint;
}

export function smsNotificationTapBodyFor(fingerprint: string): string | null {
  if (pendingFingerprint === fingerprint) return pendingBody;
  if (lastTakenFingerprint === fingerprint) return lastTakenBody;
  return null;
}

export function takeSmsNotificationTap(): string | null {
  const fingerprint = pendingFingerprint;
  lastTakenFingerprint = fingerprint;
  lastTakenBody = pendingBody;
  pendingFingerprint = null;
  pendingBody = null;
  return fingerprint;
}

export function canOpenSmsAddAfterNotificationTap(
  gate: SmsNotificationTapOpenGate,
): boolean {
  if (
    !gate.fingerprint ||
    !gate.userId ||
    !gate.featureAvailable ||
    !gate.inboxReady
  ) {
    return false;
  }
  if (gate.candidateFound) return true;
  if (gate.inboxRefreshing) return false;
  return true;
}

/** Test / dev only — clears the in-memory tap. */
export function __resetSmsNotificationTapForTests(): void {
  pendingFingerprint = null;
  pendingBody = null;
  lastTakenFingerprint = null;
  lastTakenBody = null;
  tapRememberedListeners.clear();
}
