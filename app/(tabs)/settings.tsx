import { Text, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';

/** Settings placeholder — currency, FY, PIN arrive in later tickets. */
export default function SettingsScreen() {
  const { mode, userId } = useDataMode();

  return (
    <Screen>
      <View className="flex-1 justify-center">
        <Text className="font-bold text-[24px] text-text-primary">Settings</Text>
        <Text className="mt-2 font-sans text-[15px] text-text-muted leading-5">
          Currency, financial year, and security options will live here.
        </Text>
        <View className="mt-6 rounded-card bg-surface p-4">
          <Text className="font-medium text-[13px] text-text-secondary uppercase tracking-wide">
            Storage
          </Text>
          <Text className="mt-1 font-semibold text-[16px] text-text-primary capitalize">
            {mode === 'online' ? 'Online (cloud later)' : 'Offline (this device)'}
          </Text>
          {userId ? (
            <Text className="mt-2 font-sans text-[12px] text-text-muted" numberOfLines={1}>
              Local profile ready
            </Text>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
