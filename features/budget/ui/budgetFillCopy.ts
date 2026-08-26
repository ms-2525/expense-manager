/**
 * Card copy for Budget fill rows (prototype lock).
 * Amount strings are already formatted with Settings format + currency.
 */

import type { BudgetBarTone, BudgetFlow } from '../domain';

export function budgetRemainingCopy(args: {
  active: boolean;
  flow: BudgetFlow;
  tone: BudgetBarTone | null;
  remainingMinor: number;
  spentMinor: number;
  money: (minor: number) => string;
}): string {
  if (!args.active) return 'Not active in this box';
  if (args.flow === 'income') {
    if (args.tone === 'cleared') {
      return `Cleared · ${args.money(args.spentMinor)} in`;
    }
    return `Behind by ${args.money(Math.max(0, args.remainingMinor))}`;
  }
  if (args.remainingMinor < 0) {
    return `Over by ${args.money(-args.remainingMinor)}`;
  }
  return `Remaining ${args.money(args.remainingMinor)}`;
}

export function leftoverSliceLabel(otherSubCount: number): string {
  return `All other sub-categories (${otherSubCount})`;
}

export function leftoverOtherSubCount(
  categoryId: string,
  slicedSubIds: ReadonlySet<string>,
  subs: readonly { id: string; categoryId: string }[],
): number {
  let n = 0;
  for (const sub of subs) {
    if (sub.categoryId !== categoryId) continue;
    if (slicedSubIds.has(sub.id)) continue;
    n += 1;
  }
  return n;
}

/** One-line labeled window. Open end stays Budget’s “No end”, not the shared “From date”. */
export function budgetDateRangeCopy(
  startDisplay: string,
  endDisplay: string | null,
): string {
  return `Start: ${startDisplay}    |    End: ${endDisplay ?? 'No end'}`;
}

/**
 * Parent group always shows its window. Nested leftover slices show dates
 * only when they differ from that parent (a tighter boundary).
 */
export function budgetFillShowsDates(
  parentBudgetId: string | null | undefined,
  card?: { startIso: string; endIso: string | null },
  parent?: { startIso: string; endIso: string | null } | null,
): boolean {
  if (parentBudgetId == null) return true;
  if (!card || !parent) return false;
  return (
    card.startIso !== parent.startIso ||
    (card.endIso ?? null) !== (parent.endIso ?? null)
  );
}
