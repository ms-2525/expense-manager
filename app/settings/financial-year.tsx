/**
 * Financial year start month — drives Current financial year Home period.
 * Does not rewrite stored ISO dates (ticket 08).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DEFAULT_FY_START_MONTH } from '@/domain/dates';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile, updateFyStartMonth } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  DisplayFormatPicker,
  type DisplayFormatOption,
} from '@/ui/components/DisplayFormatPicker';
import { Screen } from '@/ui/components/Screen';
import {
  fyStartMonthLabel,
  fyStartMonthOptions,
} from '@/ui/presentation';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function FinancialYearSettingsScreen() {
  const { userId } = useDataMode();
  const [month, setMonth] = useState(DEFAULT_FY_START_MONTH);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setLoadFailed(true);
      setError('Profile not ready.');
      return;
    }
    setLoading(true);
    setError(null);
    setLoadFailed(false);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (!profile) {
        setLoadFailed(true);
        setError('Could not load financial year. Profile not found.');
        return;
      }
      setMonth(profile.fyStartMonth);
    } catch (e) {
      setLoadFailed(true);
      setError(
        e instanceof Error ? e.message : 'Could not load financial year.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function selectMonth(next: number) {
    if (!userId || next === month || saving || loadFailed) return;
    setSaving(true);
    setError(null);
    const previous = month;
    setMonth(next);
    try {
      const db = await openAppDatabase();
      await updateFyStartMonth(db, userId, next);
    } catch (e) {
      setMonth(previous);
      setError(
        e instanceof Error ? e.message : 'Could not save financial year start.',
      );
    } finally {
      setSaving(false);
    }
  }

  const options: DisplayFormatOption[] = useMemo(
    () =>
      fyStartMonthOptions().map(({ month: m, title }) => ({
        id: String(m),
        title,
        sample: `FY starts ${title}`,
      })),
    [],
  );

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (loadFailed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <Text style={styles.loadError}>
            {error ?? 'Could not load financial year.'}
          </Text>
          <Button
            label="Retry"
            variant="primary"
            onPress={() => void load()}
            style={styles.retryBtn}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <DisplayFormatPicker
        intro="Start month of your financial year. Used for Home “Current financial year” windows. Stored transaction dates stay ISO — this never rewrites the ledger."
        previewValue={fyStartMonthLabel(month)}
        previewHint="FY start month"
        options={options}
        selectedId={String(month)}
        onSelect={(id) => void selectMonth(Number(id))}
        saving={saving}
        error={error}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
    gap: space[16],
  },
  loadError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  retryBtn: {
    minWidth: 140,
  },
});
