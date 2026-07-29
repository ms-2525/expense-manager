import { Text, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';

/** Home placeholder — ledger and stats arrive in later tickets. */
export default function HomeScreen() {
  const { mode } = useDataMode();

  return (
    <Screen>
      <View className="flex-1 justify-center">
        <Text className="font-bold text-[24px] text-text-primary">Home</Text>
        <Text className="mt-2 font-sans text-[15px] text-text-muted leading-5">
          Accounts, period stats, and recent activity will land here.
        </Text>
        <View className="mt-6 rounded-card bg-surface p-4">
          <Text className="font-medium text-[13px] text-text-secondary uppercase tracking-wide">
            Data mode
          </Text>
          <Text className="mt-1 font-semibold text-[18px] text-text-primary capitalize">
            {mode ?? '—'}
          </Text>
          <Text className="mt-2 font-sans text-[14px] text-text-muted">
            Mode is fixed after setup. Online account wiring is ticket 11.
          </Text>
        </View>
      </View>
    </Screen>
  );
}
