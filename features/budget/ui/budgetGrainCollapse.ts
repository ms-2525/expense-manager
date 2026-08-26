/**
 * Empty time-box sections start collapsed (spec: they stay available).
 * Lived-in sections start open. User toggles are a full set overlay.
 */

import type { BudgetGrain } from '../domain';

export function defaultCollapsedBudgetGrains(
  sections: readonly { grain: BudgetGrain; groups: readonly unknown[] }[],
): Set<BudgetGrain> {
  const next = new Set<BudgetGrain>();
  for (const section of sections) {
    if (section.groups.length === 0) next.add(section.grain);
  }
  return next;
}

export function toggleCollapsedBudgetGrain(
  current: ReadonlySet<BudgetGrain>,
  grain: BudgetGrain,
): Set<BudgetGrain> {
  const next = new Set(current);
  if (next.has(grain)) next.delete(grain);
  else next.add(grain);
  return next;
}

/** Linked-sheet focus: open that time box if the accordion is collapsed. */
export function openCollapsedBudgetGrain(
  current: ReadonlySet<BudgetGrain>,
  grain: BudgetGrain,
): Set<BudgetGrain> {
  if (!current.has(grain)) return new Set(current);
  const next = new Set(current);
  next.delete(grain);
  return next;
}

/** Period arrows belong on the open section — collapsed accordion is one row. */
export function budgetGrainShowsStepper(collapsed: boolean): boolean {
  return !collapsed;
}

/** Muted period on the collapsed header so context is not lost with the stepper. */
export function budgetGrainCollapsedPeriodLabel(
  collapsed: boolean,
  label: string,
): string | null {
  return collapsed ? label : null;
}
