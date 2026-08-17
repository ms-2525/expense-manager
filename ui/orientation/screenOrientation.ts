/**
 * Runtime screen-orientation lock.
 *
 * Do not import or `require('expo-screen-orientation')`. That package
 * calls `requireNativeModule` at load time. Metro reports the first
 * failed `require()` as a fatal error, so try/catch cannot swallow it.
 * Probe with `requireOptionalNativeModule` only.
 *
 * `app.json` orientation must be `default` (not `portrait`) so iOS
 * Info.plist lists landscape and Android can honour lockAsync.
 * Lock portrait at app launch; lock landscape only for the calendar
 * wide view. Rotation needs a native rebuild — Metro reload is not enough.
 */

import { requireOptionalNativeModule } from 'expo-modules-core';

/** Matches `expo-screen-orientation` OrientationLock. */
export const ORIENTATION_LOCK = {
  PORTRAIT_UP: 3,
  LANDSCAPE: 5,
} as const;

export type NativeScreenOrientation = {
  lockAsync?: (lock: number) => Promise<void>;
};

export function loadScreenOrientation(
  probe: () => NativeScreenOrientation | null = probeExpoScreenOrientation,
): NativeScreenOrientation | null {
  const native = probe();
  if (!native?.lockAsync) return null;
  return native;
}

function probeExpoScreenOrientation(): NativeScreenOrientation | null {
  return requireOptionalNativeModule<NativeScreenOrientation>(
    'ExpoScreenOrientation',
  );
}

export async function lockScreenOrientation(
  lock: number,
  probe?: () => NativeScreenOrientation | null,
): Promise<boolean> {
  const native = loadScreenOrientation(probe);
  if (!native?.lockAsync) return false;
  try {
    await native.lockAsync(lock);
    return true;
  } catch {
    return false;
  }
}

export function lockLandscape(
  probe?: () => NativeScreenOrientation | null,
): Promise<boolean> {
  return lockScreenOrientation(ORIENTATION_LOCK.LANDSCAPE, probe);
}

export function lockPortrait(
  probe?: () => NativeScreenOrientation | null,
): Promise<boolean> {
  return lockScreenOrientation(ORIENTATION_LOCK.PORTRAIT_UP, probe);
}
