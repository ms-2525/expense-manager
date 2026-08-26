/**
 * How a tracker cycle was marked Fully paid — compact chip for hub / cycle
 * cards; two pills on the cycle log. Domain via stays in billTrackerPaidVia.
 */

import type { BillTrackerPaidVia } from '../domain';

const VIA_TOGGLE = { label: 'Toggle' } as const;
const VIA_PAYMENT = { label: 'Payment' } as const;

/** Hub last-due and cycle-card period chip — empty when not paid. */
export function fullyPaidViaCompactLabel(
  via: BillTrackerPaidVia,
): string | null {
  if (via === 'toggle') return 'Toggle';
  if (via === 'maths') return 'Payment';
  if (via === 'both') return 'Tog+Pay';
  return null;
}

/** Cycle-log DaysPills under Fully paid — empty when not paid. */
export function fullyPaidViaPills(
  via: BillTrackerPaidVia,
): readonly { label: string }[] {
  if (via === 'toggle') return [VIA_TOGGLE];
  if (via === 'maths') return [VIA_PAYMENT];
  if (via === 'both') return [VIA_TOGGLE, VIA_PAYMENT];
  return [];
}

export function fullyPaidViaA11y(via: BillTrackerPaidVia): string | undefined {
  if (via === 'toggle') return 'Fully paid via toggle';
  if (via === 'maths') return 'Fully paid via payment';
  if (via === 'both') return 'Fully paid via toggle and payment';
  return undefined;
}
