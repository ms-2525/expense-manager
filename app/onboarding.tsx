import { Redirect, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { type DataMode } from '@/storage/mode/dataMode';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { SHOW_DATA_MODE_ONBOARDING } from '@/storage/mode/dataModeFlags';
import { Button } from '@/ui/components/Button';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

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
  const { showError, noticeDialog } = useNoticeDialog();
  const [selected, setSelected] = useState<DataMode | null>(null);
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <LoadingSpinner />
      </View>
    );
  }

  // Picker hidden (Offline-only product): keep this screen for later Online,
  // but never show it — bounce to tabs (bootstrap already saved offline).
  if (!SHOW_DATA_MODE_ONBOARDING) {
    return <Redirect href={'/(tabs)' as Href} />;
  }

  // Mode is chosen once — no casual re-onboarding (§7). Home tab is default.
  if (mode !== null) {
    return <Redirect href={'/(tabs)' as Href} />;
  }

  async function handleContinue() {
    if (!selected || saving) return;

    setSaving(true);
    try {
      await saveMode(selected);
      leaveAfterMutation(() => router.replace('/(tabs)' as Href));
    } catch (error) {
      showError(
        'Could not save',
        error,
        'Could not save your choice. Please try again.',
      );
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
            <AppPressable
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
            </AppPressable>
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

      {noticeDialog}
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
    marginTop: space[48],
    marginBottom: space[32],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize['5xl'],
    lineHeight: space[36],
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: space[12],
    fontFamily: fonts.regular,
    fontSize: fontSize.lg,
    lineHeight: space[24],
    color: colors.textMuted,
  },
  options: {
    gap: space[12],
  },
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: space[16],
  },
  cardSelected: {
    borderColor: colors.primaryInk,
    backgroundColor: colors.surface,
  },
  cardIdle: {
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surfaceAlt,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  cardBody: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: fontSize['3xl'],
    color: colors.textMuted,
  },
  cardNote: {
    marginTop: space[8],
    fontFamily: fonts.medium,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  footer: {
    marginTop: space[40],
  },
});
