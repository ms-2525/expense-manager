/**
 * Amount display format detail (PRD §12.10) — edit only inside the tile.
 * Load failures surface; failed save rolls back optimistic selection (ticket 04d).
 */

import { useCallback, useMemo, useState } from 'react';

import {
  AMOUNT_DISPLAY_FORMATS,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AMOUNT_DISPLAY_FORMAT_LABELS } from '@/ui/presentation';
import {
  updateAmountDisplayFormat,
  type UserProfile,
} from '@/storage/local/profile';
import {
  DisplayFormatPicker,
  type DisplayFormatOption,
} from '@/ui/components/DisplayFormatPicker';
import { Screen } from '@/ui/components/Screen';
import {
  ProfileSettingLoadGate,
  useProfileSettingScreen,
} from '@/ui/hooks/useProfileSettingScreen';

export default function AmountFormatSettingsScreen() {
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );

  const applyProfile = useCallback((profile: UserProfile) => {
    setAmountFormat(profile.amountDisplayFormat);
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
    notFoundMessage: 'Could not load amount format. Profile not found.',
    loadErrorFallback: 'Could not load amount format.',
  });

  async function selectFormat(format: AmountDisplayFormat) {
    await saveOptimistic({
      next: format,
      current: amountFormat,
      setLocal: setAmountFormat,
      write: (db, userId) => updateAmountDisplayFormat(db, userId, format),
      saveErrorFallback: 'Could not save amount format.',
    });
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

  return (
    <ProfileSettingLoadGate
      loading={loading}
      loadFailed={loadFailed}
      error={error}
      loadErrorFallback="Could not load amount format."
      onRetry={() => void load()}
    >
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
    </ProfileSettingLoadGate>
  );
}
