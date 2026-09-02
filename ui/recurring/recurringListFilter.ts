/**
 * Settings → Recurring list chips — Active / Ended / Paused / All.
 * Pure. Counts + filter + status paint; chrome is FilterChipStrip.
 */

import {
  recurringScheduleHasEnded,
  type RecurringScheduleConfig,
} from '@/domain/recurring';
import type { FilterChipTone } from '@/ui/components/FilterChipStrip';
import { colors, moneyFlow } from '@/ui/theme/tokens';

export type RecurringListFilterKey = 'all' | 'active' | 'ended' | 'paused';

export type RecurringListStatusKey = Exclude<RecurringListFilterKey, 'all'>;

export type RecurringListFilterChip = {
  key: RecurringListFilterKey;
  label: string;
  count: number;
};

export type RecurringListStatusInput = RecurringScheduleConfig & {
  isActive: boolean;
  startDate: string;
  endDate: string | null;
};

export type RecurringListStatusPaint = {
  icon: string;
  well: string;
  pillBg: string;
  pillBorder: string;
  pillLabel: string;
};

export function isRecurringListFilterKey(
  value: string,
): value is RecurringListFilterKey {
  return (
    value === 'all' ||
    value === 'active' ||
    value === 'ended' ||
    value === 'paused'
  );
}

export const RECURRING_LIST_CHIP_TONE: Record<
  RecurringListFilterKey,
  FilterChipTone
> = {
  all: 'blue',
  active: 'green',
  ended: 'amber',
  paused: 'red',
};

export function recurringListStatusBucket(
  template: RecurringListStatusInput,
  todayIso: string,
): RecurringListStatusKey {
  if (!template.isActive) return 'paused';
  if (
    recurringScheduleHasEnded({
      startDate: template.startDate,
      endDate: template.endDate,
      config: template,
      todayIso,
    })
  ) {
    return 'ended';
  }
  return 'active';
}

export function recurringListStatusPillLabel(
  status: RecurringListStatusKey,
): string | null {
  if (status === 'ended') return 'Ended';
  if (status === 'paused') return 'Paused';
  return null;
}

export function recurringListStatusPaint(
  status: RecurringListStatusKey,
): RecurringListStatusPaint {
  if (status === 'active') {
    return {
      icon: moneyFlow.income.solid,
      well: moneyFlow.income.soft,
      pillBg: colors.btnSuccessBg,
      pillBorder: colors.btnSuccessBorder,
      pillLabel: colors.btnSuccessLabel,
    };
  }
  if (status === 'ended') {
    return {
      icon: colors.btnWarningLabel,
      well: colors.btnWarningBg,
      pillBg: colors.btnWarningBg,
      pillBorder: colors.btnWarningBorder,
      pillLabel: colors.btnWarningLabel,
    };
  }
  return {
    icon: moneyFlow.expense.solid,
    well: moneyFlow.expense.soft,
    pillBg: colors.btnDangerBg,
    pillBorder: colors.btnDangerBorder,
    pillLabel: colors.btnDangerLabel,
  };
}

export function filterRecurringTemplates<T extends RecurringListStatusInput>(
  templates: readonly T[],
  key: RecurringListFilterKey,
  todayIso: string,
): T[] {
  if (key === 'all') return [...templates];
  return templates.filter(
    (t) => recurringListStatusBucket(t, todayIso) === key,
  );
}

export function buildRecurringListFilterChips(
  templates: readonly RecurringListStatusInput[],
  todayIso: string,
): RecurringListFilterChip[] {
  let active = 0;
  let ended = 0;
  let paused = 0;
  for (const t of templates) {
    const bucket = recurringListStatusBucket(t, todayIso);
    if (bucket === 'active') active += 1;
    else if (bucket === 'ended') ended += 1;
    else paused += 1;
  }
  return [
    { key: 'all', label: 'All', count: templates.length },
    { key: 'active', label: 'Active', count: active },
    { key: 'ended', label: 'Ended', count: ended },
    { key: 'paused', label: 'Paused', count: paused },
  ];
}
