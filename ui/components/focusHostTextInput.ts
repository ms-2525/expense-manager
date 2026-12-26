/**
 * Open the soft keyboard on a host TextInput.
 *
 * Android `TextInput.focus()` calls `showSoftInput` once. That ask is dropped
 * while a closing picker Modal still owns the window, and a later `focus()`
 * is ignored because JS already marked the field focused (`TextInputState`).
 * Wait for `keyboardDidShow`. If it does not arrive, blur (clears the latch)
 * and focus again after a short gap — a show in the same frame as hide is
 * ignored. Stop when the keyboard is up, the field loses focus, or the
 * attempt cap is hit. On give-up, blur so a finger tap can still open the
 * keyboard. iOS focuses once.
 */

import { Keyboard, Platform, type KeyboardEvent } from 'react-native';

import { imeHeightOpen } from '@/ui/components/overlaySheetReady';

/** Long enough that a keyboard which is actually opening is not blurred. */
export const hostImeShowWaitMs = 500;

/** Let `hideSoftInput` finish before the next `showSoftInput`. */
export const hostImeBlurToFocusGapMs = 80;

export const hostImeMaxAttempts = 3;

export type HostTextInputHandle = {
  focus: () => void;
  blur: () => void;
  isFocused?: () => boolean;
};

function fieldIsFocused(input: HostTextInputHandle): boolean {
  if (typeof input.isFocused !== 'function') return true;
  return input.isFocused();
}

function keyboardIsUp(): boolean {
  if (Keyboard.isVisible()) return true;
  return imeHeightOpen(Keyboard.metrics()?.height);
}

/**
 * Focus `input` and keep asking Android until the keyboard shows.
 * Returns cancel (unmount / a newer request).
 * No-op when there is no focusable input.
 */
export function focusHostTextInput(
  input: HostTextInputHandle | null | undefined,
): () => void {
  if (
    input == null ||
    typeof input.focus !== 'function' ||
    typeof input.blur !== 'function'
  ) {
    return () => {};
  }

  if (Platform.OS !== 'android') {
    input.focus();
    return () => {};
  }

  const keyboardAlreadyOpen = keyboardIsUp();
  if (fieldIsFocused(input) && keyboardAlreadyOpen) {
    return () => {};
  }

  let stopped = false;
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const finish = () => {
    if (stopped) return;
    stopped = true;
    if (timer != null) {
      clearTimeout(timer);
      timer = null;
    }
    subscription.remove();
  };

  const armShowWait = () => {
    timer = setTimeout(() => {
      timer = null;
      if (stopped) return;
      if (!fieldIsFocused(input)) {
        finish();
        return;
      }
      beginAttempt();
    }, hostImeShowWaitMs);
  };

  const beginAttempt = () => {
    if (stopped) return;
    if (attempts >= hostImeMaxAttempts) {
      if (fieldIsFocused(input)) input.blur();
      finish();
      return;
    }
    const mustClearLatch = attempts > 0 || fieldIsFocused(input);
    attempts += 1;
    if (mustClearLatch) {
      input.blur();
      timer = setTimeout(() => {
        timer = null;
        if (stopped) return;
        input.focus();
        armShowWait();
      }, hostImeBlurToFocusGapMs);
      return;
    }
    input.focus();
    // An already-open IME stays up when focus moves — no keyboardDidShow
    // arrives, so treat the focused field as success instead of retrying.
    if (keyboardAlreadyOpen && fieldIsFocused(input)) {
      finish();
      return;
    }
    armShowWait();
  };

  const onShow = (event: KeyboardEvent) => {
    if (stopped) return;
    if (!imeHeightOpen(event?.endCoordinates?.height)) return;
    // A show while we are between blur and the next focus is not this field.
    // Do not cancel the retry that is already scheduled.
    if (!fieldIsFocused(input)) return;
    finish();
  };

  const subscription = Keyboard.addListener('keyboardDidShow', onShow);
  beginAttempt();
  return finish;
}
