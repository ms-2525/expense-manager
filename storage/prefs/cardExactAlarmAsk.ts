import AsyncStorage from '@react-native-async-storage/async-storage';

/** Once per install — the card reminder bell may ask Android for exact alarms. */
export const CARD_EXACT_ALARM_ASK_KEY = 'em:card_exact_alarm_asked';

export async function hasCardExactAlarmBeenAsked(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(CARD_EXACT_ALARM_ASK_KEY);
    return raw === '1';
  } catch {
    // Missing/broken storage → treat as not asked (one extra settings prompt).
    return false;
  }
}

export async function markCardExactAlarmAsked(): Promise<void> {
  try {
    await AsyncStorage.setItem(CARD_EXACT_ALARM_ASK_KEY, '1');
  } catch {
    // The prompt decision still falls back to the Off→On toggle.
  }
}
