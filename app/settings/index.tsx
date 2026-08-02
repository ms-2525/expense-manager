import { Redirect, type Href } from 'expo-router';

/**
 * Settings stack anchor — must exist so the stack never defaults to the first
 * declared master screen (`accounts`). Deep links to /settings/* keep this as
 * the back target; bare /settings returns to the Settings tab.
 */
export default function SettingsStackIndex() {
  return <Redirect href={'/(tabs)/settings' as Href} />;
}
