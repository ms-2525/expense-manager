import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { type DataMode } from '@/storage/mode/dataMode';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { Screen } from '@/ui/components/Screen';
import { colors } from '@/ui/theme/tokens';

type ModeOption = {
  mode: DataMode;
  title: string;
  description: string;
  note?: string;
};

const OPTIONS: ModeOption[] = [
  {
    mode: 'offline',
    title: 'Offline',
    description:
      'All data stays on this phone. Full features without an account or internet.',
  },
  {
    mode: 'online',
    title: 'Online',
    description:
      'Cloud-backed ledger with sign-in. Works offline as view-only after sync.',
    note: 'Account setup comes later — you can explore the app shell first.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { mode, isLoading, saveMode } = useDataMode();
  const [selected, setSelected] = useState<DataMode | null>(null);
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Mode is chosen once — no casual re-onboarding (§7).
  if (mode !== null) {
    return <Redirect href="/(tabs)" />;
  }

  async function handleContinue() {
    if (!selected || saving) return;

    setSaving(true);
    try {
      await saveMode(selected);
      router.replace('/(tabs)');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not save your choice. Please try again.';
      Alert.alert('Could not save', message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll>
      <View className="mt-12 mb-8">
        <Text className="font-bold text-[28px] text-text-primary leading-9">
          How do you want to use the app?
        </Text>
        <Text className="mt-3 font-sans text-[16px] text-text-muted leading-6">
          Choose once. Offline keeps everything on this device; Online uses the
          cloud when you are signed in.
        </Text>
      </View>

      <View className="gap-3">
        {OPTIONS.map((option) => {
          const isSelected = selected === option.mode;
          return (
            <Pressable
              key={option.mode}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelected(option.mode)}
              className={`rounded-card border p-4 ${
                isSelected
                  ? 'border-primary bg-surface'
                  : 'border-text-muted/20 bg-surface-alt'
              }`}
            >
              <Text className="font-semibold text-[18px] text-text-primary">
                {option.title}
              </Text>
              <Text className="mt-2 font-sans text-[15px] text-text-muted leading-5">
                {option.description}
              </Text>
              {option.note ? (
                <Text className="mt-2 font-medium text-[13px] text-text-secondary">
                  {option.note}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View className="mt-10">
        <Button
          label="Continue"
          onPress={handleContinue}
          disabled={!selected}
          loading={saving}
        />
      </View>
    </Screen>
  );
}
