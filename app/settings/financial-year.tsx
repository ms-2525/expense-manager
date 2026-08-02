/**
 * Financial year start month — drives Current financial year Home period.
 * Does not rewrite stored ISO dates (ticket 08).
 */

import { useCallback, useMemo, useState } from 'react';

import { DEFAULT_FY_START_MONTH } from '@/domain/dates';
import {
  updateFyStartMonth,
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
import {
  fyStartMonthLabel,
  fyStartMonthOptions,
} from '@/ui/presentation';

export default function FinancialYearSettingsScreen() {
  const [month, setMonth] = useState(DEFAULT_FY_START_MONTH);

  const applyProfile = useCallback((profile: UserProfile) => {
    setMonth(profile.fyStartMonth);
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
    notFoundMessage: 'Could not load financial year. Profile not found.',
    loadErrorFallback: 'Could not load financial year.',
  });

  async function selectMonth(next: number) {
    await saveOptimistic({
      next,
      current: month,
      setLocal: setMonth,
      write: (db, userId) => updateFyStartMonth(db, userId, next),
      saveErrorFallback: 'Could not save financial year start.',
    });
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

  return (
    <ProfileSettingLoadGate
      loading={loading}
      loadFailed={loadFailed}
      error={error}
      loadErrorFallback="Could not load financial year."
      onRetry={() => void load()}
    >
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
    </ProfileSettingLoadGate>
  );
}
