import AsyncStorage from '@react-native-async-storage/async-storage';

export const SMS_PERMISSION_ASK_KEY = 'em:sms_permission_in_app_asked';

export type SmsInAppAskState = 'pending' | 'accepted' | 'declined';

export async function getSmsInAppAskState(): Promise<SmsInAppAskState> {
  const raw = await AsyncStorage.getItem(SMS_PERMISSION_ASK_KEY);
  if (raw === 'accepted' || raw === 'declined') return raw;
  return 'pending';
}

export async function setSmsInAppAskState(
  state: Exclude<SmsInAppAskState, 'pending'>,
): Promise<void> {
  await AsyncStorage.setItem(SMS_PERMISSION_ASK_KEY, state);
}
