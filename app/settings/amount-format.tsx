/**
 * Amount display format detail (PRD §12.10) — edit only inside the tile.
 * Load failures surface; failed save rolls back optimistic selection (ticket 04d).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  AMOUNT_DISPLAY_FORMATS,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AMOUNT_DISPLAY_FORMAT_LABELS } from '@/ui/presentation';
import { openAppDatabase } from '@/storage/local';
import {
  getUserProfile,
  updateAmountDisplayFormat,
} from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  DisplayFormatPicker,
  type DisplayFormatOption,
} from '@/ui/components/DisplayFormatPicker';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function AmountFormatSettingsScreen() {
  const { userId } = useDataMode();
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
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
        setError('Could not load amount format. Profile not found.');
        return;
      }
      setAmountFormat(profile.amountDisplayFormat);
    } catch (e) {
      setLoadFailed(true);
      setError(
        e instanceof Error ? e.message : 'Could not load amount format.',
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

  async function selectFormat(format: AmountDisplayFormat) {
    if (!userId || format === amountFormat || saving || loadFailed) return;
    setSaving(true);
    setError(null);
    const previous = amountFormat;
    setAmountFormat(format);
    try {
      const db = await openAppDatabase();
      await updateAmountDisplayFormat(db, userId, format);
    } catch (e) {
      setAmountFormat(previous);
      setError(
        e instanceof Error ? e.message : 'Could not save amount format.',
      );
    } finally {
      setSaving(false);
    }
  }

  const options: DisplayFormatOption[] = useMemo(
    () =>
      AMOUNT_DISPLAY_FORMATS.map((format) => {
        const meta = AMOUNT_DISPLAY_FORMAT_LABELS[format];
        return {
          id: format,
          title: meta.title,
          sample: `Example: ₹${meta.sample}`,
        };
      }),
    [],
  );

  const previewMeta = AMOUNT_DISPLAY_FORMAT_LABELS[amountFormat];
  const previewValue = `₹${previewMeta.sample}`;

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
            {error ?? 'Could not load amount format.'}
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
        intro="How money amounts appear and how you type them. Stored values always stay as integer paise (no float) in the database."
        previewValue={previewValue}
        previewHint={previewMeta.title}
        options={options}
        selectedId={amountFormat}
        onSelect={(id) => void selectFormat(id as AmountDisplayFormat)}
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
