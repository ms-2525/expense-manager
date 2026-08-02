import { subDays, subMinutes } from 'date-fns';

export const CATCH_UP_OVERLAP_MINUTES = 15;
export const FULL_RESCAN_DAYS = 90;
export const FULL_RESCAN_MAX_MESSAGES = 100;

export type TimestampedSms = {
  receivedAt: string;
};

/** Catch-up reads from last sync minus overlap (PRD §7.0). */
export function catchUpWindowStart(
  lastSmsSyncAt: string | null,
): Date | null {
  if (!lastSmsSyncAt) return null;
  return subMinutes(new Date(lastSmsSyncAt), CATCH_UP_OVERLAP_MINUTES);
}

export function isInCatchUpWindow(
  receivedAt: string,
  lastSmsSyncAt: string | null,
): boolean {
  if (!lastSmsSyncAt) return true;
  const start = catchUpWindowStart(lastSmsSyncAt);
  if (!start) return true;
  return new Date(receivedAt) >= start;
}

export function isInFullRescanDateWindow(
  receivedAt: string,
  now: Date = new Date(),
): boolean {
  const cutoff = subDays(now, FULL_RESCAN_DAYS);
  return new Date(receivedAt) >= cutoff;
}

/**
 * Full Rescan selection — last 90 days, newest first, max 100 (PRD §7.0).
 */
export function selectFullRescanMessages<T extends TimestampedSms>(
  messages: readonly T[],
  now: Date = new Date(),
): T[] {
  const cutoff = subDays(now, FULL_RESCAN_DAYS);
  return [...messages]
    .filter((m) => new Date(m.receivedAt) >= cutoff)
    .sort(
      (a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
    )
    .slice(0, FULL_RESCAN_MAX_MESSAGES);
}

export function shouldHideByFingerprint(
  fingerprint: string,
  states: Readonly<Record<string, 'cancelled' | 'added'>>,
): boolean {
  const state = states[fingerprint];
  return state === 'cancelled' || state === 'added';
}

/** Advance watermark to at least the handled message receivedAt. */
export function advanceSyncWatermark(
  current: string | null,
  receivedAt: string,
): string {
  if (!current) return receivedAt;
  return new Date(receivedAt) > new Date(current) ? receivedAt : current;
}
