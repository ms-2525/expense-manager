/** How long the app may stay in true background before PIN is required again. */
export const APP_PIN_BACKGROUND_GRACE_MS = 30_000;

/**
 * Decide whether returning from background should show the PIN lock.
 * Prefer `reducePinLockOnAppStateChange` at the AppState boundary — it only
 * starts this clock on `background` (not transitional `inactive`).
 * Cold start / process kill start locked separately (fail closed).
 */
export function shouldLockAfterBackground(input: {
  pinEnabled: boolean;
  backgroundedAtMs: number | null;
  nowMs: number;
  graceMs?: number;
}): boolean {
  if (!input.pinEnabled) return false;
  if (input.backgroundedAtMs == null) return true;
  const grace = input.graceMs ?? APP_PIN_BACKGROUND_GRACE_MS;
  return input.nowMs - input.backgroundedAtMs >= grace;
}
