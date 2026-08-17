/**
 * Recurring template draft dirty check (leave guard).
 * Values + end-date toggle — same snapshotsEqual used by AccountForm.
 */

import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import type { RecurringTemplateFormValues } from '@/ui/recurring/buildRecurringTemplateInput';

export type RecurringTemplateFormSnapshot = {
  values: RecurringTemplateFormValues;
  hasEndDate: boolean;
};

export function isRecurringTemplateFormDirty(
  current: RecurringTemplateFormSnapshot,
  baseline: RecurringTemplateFormSnapshot,
): boolean {
  return !snapshotsEqual(current, baseline);
}
