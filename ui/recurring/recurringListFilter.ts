/**
 * Settings → Recurring list chips — Active / Paused / All.
 * Pure. Counts + filter only; chrome is FilterChipStrip.
 */

export type RecurringListFilterKey = 'all' | 'active' | 'paused';

export type RecurringListFilterChip = {
  key: RecurringListFilterKey;
  label: string;
  count: number;
};

export function isRecurringListFilterKey(
  value: string,
): value is RecurringListFilterKey {
  return value === 'all' || value === 'active' || value === 'paused';
}

export function recurringListStatusBucket(
  template: { isActive: boolean },
): Exclude<RecurringListFilterKey, 'all'> {
  return template.isActive ? 'active' : 'paused';
}

export function filterRecurringTemplates<T extends { isActive: boolean }>(
  templates: readonly T[],
  key: RecurringListFilterKey,
): T[] {
  if (key === 'all') return [...templates];
  return templates.filter((t) => recurringListStatusBucket(t) === key);
}

export function buildRecurringListFilterChips(
  templates: readonly { isActive: boolean }[],
): RecurringListFilterChip[] {
  let active = 0;
  let paused = 0;
  for (const t of templates) {
    if (t.isActive) active += 1;
    else paused += 1;
  }
  return [
    { key: 'all', label: 'All', count: templates.length },
    { key: 'active', label: 'Active', count: active },
    { key: 'paused', label: 'Paused', count: paused },
  ];
}
