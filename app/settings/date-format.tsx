/**
 * Date + time display format detail (PRD §12.10) — edit only inside the tile.
 * Load failures surface; failed save rolls back optimistic selection (ticket 04d).
 */

import { useCallback, useMemo, useState } from 'react';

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
import {
  updateDateDisplayFormat,
  updateTimeDisplayFormat,
  type UserProfile,
} from '@/storage/local/profile';
import {
  DisplayFormatPicker,
  DisplayFormatSection,
  type DisplayFormatOption,
} from '@/ui/components/DisplayFormatPicker';
import { Screen } from '@/ui/components/Screen';
import {
  ProfileSettingLoadGate,
  useProfileSettingScreen,
} from '@/ui/hooks/useProfileSettingScreen';

const SAMPLE_ISO = '2026-01-05';
/** Fixed sample clock for previews (storage HH:mm). */
const SAMPLE_HM = '14:30';

export default function DateFormatSettingsScreen() {
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [timeFormat, setTimeFormat] = useState<TimeDisplayFormat>(
    DEFAULT_TIME_DISPLAY_FORMAT,
  );

  const applyProfile = useCallback((profile: UserProfile) => {
    setDateFormat(profile.dateDisplayFormat);
    setTimeFormat(profile.timeDisplayFormat);
  }, []);

  const {
    loading,
    loadFailed,
    saving,
    error,
    load,
    saveOptimistic,
  } = useProfileSettingScreen({
    applyProfile,
    notFoundMessage: 'Could not load date format. Profile not found.',
    loadErrorFallback: 'Could not load date format.',
  });

  async function selectDateFormat(format: DateDisplayFormat) {
    await saveOptimistic({
      next: format,
      current: dateFormat,
      setLocal: setDateFormat,
      write: (db, userId) => updateDateDisplayFormat(db, userId, format),
      saveErrorFallback: 'Could not save date format.',
    });
  }

  async function selectTimeFormat(format: TimeDisplayFormat) {
    await saveOptimistic({
      next: format,
      current: timeFormat,
      setLocal: setTimeFormat,
      write: (db, userId) => updateTimeDisplayFormat(db, userId, format),
      saveErrorFallback: 'Could not save time format.',
    });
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

  return (
    <ProfileSettingLoadGate
      loading={loading}
      loadFailed={loadFailed}
      error={error}
      loadErrorFallback="Could not load date format."
      onRetry={() => void load()}
    >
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
    </ProfileSettingLoadGate>
  );
}
