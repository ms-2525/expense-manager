/**
 * ISO YYYY-MM-DD windows for parent vs leftover-slice cards.
 * Lexicographic compare is valid for this storage format.
 */

export type BudgetDateRange = {
  startIso: string;
  endIso: string | null;
};

export function budgetRangesOverlap(
  aStart: string,
  aEnd: string | null,
  bStart: string,
  bEnd: string | null,
): boolean {
  if (aEnd != null && bStart > aEnd) return false;
  if (bEnd != null && aStart > bEnd) return false;
  return true;
}

export function budgetRangeContainsIso(
  dateIso: string,
  startIso: string,
  endIso: string | null,
): boolean {
  if (dateIso < startIso) return false;
  if (endIso != null && dateIso > endIso) return false;
  return true;
}

/** True when the inner window never sticks out past the outer window. */
export function budgetRangeContainedIn(
  inner: BudgetDateRange,
  outer: BudgetDateRange,
): boolean {
  if (inner.startIso < outer.startIso) return false;
  if (inner.endIso == null) return outer.endIso == null;
  if (outer.endIso != null && inner.endIso > outer.endIso) return false;
  return true;
}

/**
 * Shrink an inner window so it fits the outer one.
 * Open inner + closed outer becomes the outer end. Empty result is null.
 */
export function clipBudgetRangeToParent(
  inner: BudgetDateRange,
  outer: BudgetDateRange,
): BudgetDateRange | null {
  const startIso =
    inner.startIso < outer.startIso ? outer.startIso : inner.startIso;
  let endIso = inner.endIso;
  if (outer.endIso != null) {
    if (endIso == null || endIso > outer.endIso) endIso = outer.endIso;
  }
  if (endIso != null && endIso < startIso) return null;
  return { startIso, endIso };
}

/**
 * Parent date edit: slices that still match the old parent follow it.
 * Independent (tighter) slices stay, clipped if the parent shrinks over them.
 */
export function planChildDatesOnParentEdit(args: {
  previousParent: BudgetDateRange;
  nextParent: BudgetDateRange;
  child: BudgetDateRange;
}): BudgetDateRange | null {
  const followed =
    args.child.startIso === args.previousParent.startIso &&
    args.child.endIso === args.previousParent.endIso;
  if (followed) {
    return {
      startIso: args.nextParent.startIso,
      endIso: args.nextParent.endIso,
    };
  }
  return clipBudgetRangeToParent(args.child, args.nextParent);
}
