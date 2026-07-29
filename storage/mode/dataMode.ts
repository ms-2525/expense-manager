import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Offline vs Online storage path (PRD §7).
 * Persisted until ticket 02 migrates into user_profile.data_mode.
 */
export type DataMode = 'offline' | 'online';

export const DATA_MODE_STORAGE_KEY = 'em:data_mode';

const VALID_MODES = new Set<DataMode>(['offline', 'online']);

function isDataMode(value: string | null): value is DataMode {
  return value !== null && VALID_MODES.has(value as DataMode);
}

/** Returns null when the user has not completed onboarding. */
export async function getDataMode(): Promise<DataMode | null> {
  const raw = await AsyncStorage.getItem(DATA_MODE_STORAGE_KEY);
  if (raw === null) return null;
  if (!isDataMode(raw)) {
    await AsyncStorage.removeItem(DATA_MODE_STORAGE_KEY);
    return null;
  }
  return raw;
}

/**
 * Persist mode choice. Throws on write failure so UI can show an error
 * and avoid false success (PRD §7.2.1 save honesty).
 */
export async function setDataMode(mode: DataMode): Promise<void> {
  if (!VALID_MODES.has(mode)) {
    throw new Error(`Invalid data mode: ${mode}`);
  }
  await AsyncStorage.setItem(DATA_MODE_STORAGE_KEY, mode);
  const verified = await AsyncStorage.getItem(DATA_MODE_STORAGE_KEY);
  if (verified !== mode) {
    throw new Error('Failed to save data mode. Please try again.');
  }
}

/** Test / reset helper — not used by product UI. */
export async function clearDataMode(): Promise<void> {
  await AsyncStorage.removeItem(DATA_MODE_STORAGE_KEY);
}
