import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export async function checkNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const settings = await Notifications.getPermissionsAsync();
  return settings.granted === true;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted === true;
}
