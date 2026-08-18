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
};

let pendingFingerprint: string | null = null;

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

export function rememberSmsNotificationTap(fingerprint: string): void {
  const trimmed = fingerprint.trim();
  if (!trimmed) return;
  pendingFingerprint = trimmed;
}

export function peekSmsNotificationTap(): string | null {
  return pendingFingerprint;
}

export function takeSmsNotificationTap(): string | null {
  const fingerprint = pendingFingerprint;
  pendingFingerprint = null;
  return fingerprint;
}

export function canOpenSmsAddAfterNotificationTap(
  gate: SmsNotificationTapOpenGate,
): boolean {
  return Boolean(
    gate.fingerprint &&
      gate.userId &&
      gate.featureAvailable &&
      gate.inboxReady,
  );
}

/** Test / dev only — clears the in-memory tap. */
export function __resetSmsNotificationTapForTests(): void {
  pendingFingerprint = null;
}
