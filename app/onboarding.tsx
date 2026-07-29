import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { type DataMode } from '@/storage/mode/dataMode';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, radii } from '@/ui/theme/tokens';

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
      <View style={styles.centered}>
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
      <View style={styles.header}>
        <Text style={styles.title}>How do you want to use the app?</Text>
        <Text style={styles.subtitle}>
          Choose once. Offline keeps everything on this device; Online uses the
          cloud when you are signed in.
        </Text>
      </View>

      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const isSelected = selected === option.mode;
          return (
            <Pressable
              key={option.mode}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelected(option.mode)}
              style={[styles.card, isSelected ? styles.cardSelected : styles.cardIdle]}
            >
              <Text style={styles.cardTitle}>{option.title}</Text>
              <Text style={styles.cardBody}>{option.description}</Text>
              {option.note ? (
                <Text style={styles.cardNote}>{option.note}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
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

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    marginTop: 48,
    marginBottom: 32,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textMuted,
  },
  options: {
    gap: 12,
  },
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: 16,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  cardIdle: {
    borderColor: 'rgba(127, 139, 164, 0.25)',
    backgroundColor: colors.surfaceAlt,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  cardBody: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  cardNote: {
    marginTop: 8,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  footer: {
    marginTop: 40,
  },
});
