/** How long the app may stay backgrounded before PIN is required again. */
export const APP_PIN_BACKGROUND_GRACE_MS = 30_000;

/**
 * Decide whether returning from background should show the PIN lock.
 * Cold start / process kill never call this with a live timestamp — those
 * paths start locked separately (fail closed).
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
