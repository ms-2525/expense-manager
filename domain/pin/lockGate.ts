/**
 * When the App PIN wall must cover the UI.
 *
 * Unknown / thrown PIN reads fail closed. Splash stays up until statusKnown
 * (`PinLockProvider` hides it). Do not use `ready && pinEnabled` — that
 * flashes Home on cold start and skips the wall if the hash read throws.
 */

export type PinLockGateInput = {
  /** True after isAppPinEnabled settled (on, off, or thrown). */
  statusKnown: boolean;
  pinEnabled: boolean;
  sessionUnlocked: boolean;
  /** True when the PIN-enabled read threw. */
  readFailed: boolean;
};

/** Cover Home: waiting chrome, error lock, or the PIN keypad. */
export function pinLockCoversApp(input: PinLockGateInput): boolean {
  if (!input.statusKnown || input.readFailed) return true;
  return input.pinEnabled && !input.sessionUnlocked;
}

/** Keypad + Forgot — not the blank waiting cover. */
export function pinLockShowsKeypad(input: PinLockGateInput): boolean {
  if (!input.statusKnown) return false;
  if (input.readFailed) return true;
  return input.pinEnabled && !input.sessionUnlocked;
}

/** Native splash may hide only after the PIN read has settled. */
export function pinSplashMayHide(statusKnown: boolean): boolean {
  return statusKnown;
}
