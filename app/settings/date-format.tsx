/**
 * Date + time display format detail (PRD §12.10) — edit only inside the tile.
 * Load failures surface; failed save rolls back optimistic selection (ticket 04d).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  DATE_DISPLAY_FORMATS,
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
  formatHmForDisplay,
  formatIsoForDisplay,
  TIME_DISPLAY_FORMATS,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import { TIME_DISPLAY_FORMAT_LABELS } from '@/ui/presentation';
import { openAppDatabase } from '@/storage/local';
import {
  getUserProfile,
  updateDateDisplayFormat,
  updateTimeDisplayFormat,
} from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  DisplayFormatPicker,
  DisplayFormatSection,
  type DisplayFormatOption,
} from '@/ui/components/DisplayFormatPicker';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

const SAMPLE_ISO = '2026-01-05';
/** Fixed sample clock for previews (storage HH:mm). */
const SAMPLE_HM = '14:30';

export default function DateFormatSettingsScreen() {
  const { userId } = useDataMode();
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [timeFormat, setTimeFormat] = useState<TimeDisplayFormat>(
    DEFAULT_TIME_DISPLAY_FORMAT,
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
        setError('Could not load date format. Profile not found.');
        return;
      }
      setDateFormat(profile.dateDisplayFormat);
      setTimeFormat(profile.timeDisplayFormat);
    } catch (e) {
      setLoadFailed(true);
      setError(
        e instanceof Error ? e.message : 'Could not load date format.',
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

  async function selectDateFormat(format: DateDisplayFormat) {
    if (!userId || format === dateFormat || saving || loadFailed) return;
    setSaving(true);
    setError(null);
    const previous = dateFormat;
    setDateFormat(format);
    try {
      const db = await openAppDatabase();
      await updateDateDisplayFormat(db, userId, format);
    } catch (e) {
      setDateFormat(previous);
      setError(e instanceof Error ? e.message : 'Could not save date format.');
    } finally {
      setSaving(false);
    }
  }

  async function selectTimeFormat(format: TimeDisplayFormat) {
    if (!userId || format === timeFormat || saving || loadFailed) return;
    setSaving(true);
    setError(null);
    const previous = timeFormat;
    setTimeFormat(format);
    try {
      const db = await openAppDatabase();
      await updateTimeDisplayFormat(db, userId, format);
    } catch (e) {
      setTimeFormat(previous);
      setError(e instanceof Error ? e.message : 'Could not save time format.');
    } finally {
      setSaving(false);
    }
  }

  const dateOptions: DisplayFormatOption[] = useMemo(
    () =>
      DATE_DISPLAY_FORMATS.map((format) => ({
        id: format,
        title: format,
        sample: `Example: ${formatIsoForDisplay(SAMPLE_ISO, format, {
          withWeekday: true,
        })}`,
      })),
    [],
  );

  const timeOptions: DisplayFormatOption[] = useMemo(
    () =>
      TIME_DISPLAY_FORMATS.map((format) => {
        const meta = TIME_DISPLAY_FORMAT_LABELS[format];
        return {
          id: format,
          title: meta.title,
          sample: `Example: ${formatHmForDisplay(SAMPLE_HM, format)}`,
        };
      }),
    [],
  );

  const datePreview = formatIsoForDisplay(SAMPLE_ISO, dateFormat, {
    withWeekday: true,
  });
  const timePreview = formatHmForDisplay(SAMPLE_HM, timeFormat);
  const previewHint = `${dateFormat} · ${TIME_DISPLAY_FORMAT_LABELS[timeFormat].title}`;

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
            {error ?? 'Could not load date format.'}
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
        intro="How dates appear in the app. Stored values always stay as YYYY-MM-DD in the database so 5 Jan never becomes 1 May."
        previewValue={datePreview}
        previewSecondary={timePreview}
        previewHint={previewHint}
        options={dateOptions}
        selectedId={dateFormat}
        onSelect={(id) => void selectDateFormat(id as DateDisplayFormat)}
        saving={saving}
        error={error}
      >
        <DisplayFormatSection
          title="Time format"
          intro="How times appear on transactions. Stored values always stay as HH:mm (24-hour) in the database."
          options={timeOptions}
          selectedId={timeFormat}
          onSelect={(id) => void selectTimeFormat(id as TimeDisplayFormat)}
          saving={saving}
        />
      </DisplayFormatPicker>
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
