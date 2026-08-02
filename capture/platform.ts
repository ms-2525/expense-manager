import { Platform } from 'react-native';

/** SMS Helper is Android-only — hide all entry points on iOS (PRD §4). */
export function isSmsFeatureAvailable(): boolean {
  return Platform.OS === 'android';
}
