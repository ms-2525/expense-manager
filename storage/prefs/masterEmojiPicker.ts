/**
 * Persisted master emoji quick-pick order (MRU).
 * Updated only when a form successfully saves an icon — not on picker taps.
 *
 * getSnapshot must return a stable reference when the list is unchanged
 * (useSyncExternalStore infinite loop if a new array is allocated each read).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  bumpMasterEmojiPicker,
  resolveMasterEmojiPicker,
} from '@/domain/masters/masterEmojiPicker';

export const MASTER_EMOJI_PICKER_STORAGE_KEY = 'em:master_emoji_picker';

/** Stable default list for empty cache / first paint. */
const DEFAULT_SNAPSHOT: string[] = resolveMasterEmojiPicker(null);

/** Always a concrete array so getSnapshot stays referentially stable. */
let cache: string[] = DEFAULT_SNAPSHOT;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function samePickerOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((emoji, i) => emoji === b[i]);
}

/**
 * Replace cache only when order changes; keep previous reference otherwise.
 */
function setCache(next: string[]): string[] {
  if (samePickerOrder(cache, next)) {
    return cache;
  }
  cache = samePickerOrder(next, DEFAULT_SNAPSHOT) ? DEFAULT_SNAPSHOT : next;
  notify();
  return cache;
}

/** Subscribe to picker list changes (for useSyncExternalStore). */
export function subscribeMasterEmojiPicker(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

/** Sync snapshot — same array reference until a real MRU bump. */
export function getMasterEmojiPickerSnapshot(): string[] {
  return cache;
}

function parseStored(raw: string | null): string[] | null {
  if (raw == null || raw === '') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const strings = parsed.filter((item): item is string => typeof item === 'string');
    return strings.length > 0 ? strings : null;
  } catch {
    return null;
  }
}

async function readStoredList(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(MASTER_EMOJI_PICKER_STORAGE_KEY);
  return resolveMasterEmojiPicker(parseStored(raw));
}

/**
 * Load persisted MRU (or defaults). Idempotent; no re-render if order unchanged.
 */
export async function loadMasterEmojiPicker(): Promise<string[]> {
  try {
    return setCache(await readStoredList());
  } catch {
    return setCache(DEFAULT_SNAPSHOT);
  }
}

/**
 * Record a successful icon save: bump emoji to front, persist, notify UI.
 * No-op for empty/null/monogram. Never throws — preference must not break form save.
 */
export async function recordMasterEmojiUsed(
  raw: string | null | undefined,
): Promise<void> {
  try {
    const current = await readStoredList();
    const next = bumpMasterEmojiPicker(current, raw);
    if (samePickerOrder(next, current)) {
      setCache(current);
      return;
    }
    await AsyncStorage.setItem(
      MASTER_EMOJI_PICKER_STORAGE_KEY,
      JSON.stringify(next),
    );
    setCache(next);
  } catch {
    // Preference only — ignore I/O failures.
  }
}

/** Test / reset helper — not used by product UI. */
export async function clearMasterEmojiPicker(): Promise<void> {
  await AsyncStorage.removeItem(MASTER_EMOJI_PICKER_STORAGE_KEY);
  setCache(DEFAULT_SNAPSHOT);
}
