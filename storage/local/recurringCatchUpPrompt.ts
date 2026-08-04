/**
 * App-open catch-up prompt deferral.
 *
 * Close / Back defers the *current* pending set. Reload / next open must not
 * re-open the same list (dev reload was dumping users on catch-up every time).
 * Auto-prompt again only when the pending candidate set changes (new dues,
 * resolved items, etc.). Manual open from Settings is unaffected.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@expense_manager/recurring_catch_up_deferred_fp';

/** Stable fingerprint of pending catch-up rows (template + scheduled date keys). */
export function catchUpCandidateFingerprint(
  candidates: ReadonlyArray<{ key: string }>,
): string {
  if (candidates.length === 0) return '';
  return [...candidates.map((c) => c.key)].sort().join('|');
}

export async function getDeferredCatchUpFingerprint(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function setDeferredCatchUpFingerprint(
  fingerprint: string,
): Promise<void> {
  try {
    if (fingerprint === '') {
      await AsyncStorage.removeItem(STORAGE_KEY);
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEY, fingerprint);
  } catch {
    // Non-fatal — worst case is an extra prompt.
  }
}

/**
 * True when Host should auto-open the catch-up modal for this candidate list.
 * Empty list → never. Same fingerprint as last Close → skip (deferred).
 */
export async function shouldAutoPromptCatchUp(
  candidates: ReadonlyArray<{ key: string }>,
): Promise<boolean> {
  if (candidates.length === 0) return false;
  const fp = catchUpCandidateFingerprint(candidates);
  const deferred = await getDeferredCatchUpFingerprint();
  return deferred !== fp;
}

/** Call when user leaves catch-up (Back / Close) so the same set is not re-pushed. */
export async function deferCatchUpPrompt(
  candidates: ReadonlyArray<{ key: string }>,
): Promise<void> {
  await setDeferredCatchUpFingerprint(
    catchUpCandidateFingerprint(candidates),
  );
}
