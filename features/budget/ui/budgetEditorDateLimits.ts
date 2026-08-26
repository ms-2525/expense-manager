/**
 * Calendar bounds for a leftover-slice Add/Edit.
 * Parent start is the floor. Parent end is the ceiling when the category has one.
 */

function earlierIso(a: string | null, b: string | null): string | null {
  if (a == null || a === '') return b;
  if (b == null || b === '') return a;
  return a <= b ? a : b;
}

function laterIso(a: string | null, b: string | null): string | null {
  if (a == null || a === '') return b;
  if (b == null || b === '') return a;
  return a >= b ? a : b;
}

export type BudgetEditorDateLimits = {
  startMinIso: string | null;
  startMaxIso: string | null;
  endMinIso: string | null;
  endMaxIso: string | null;
};

export function budgetEditorDateLimits(args: {
  parentStartIso: string | null | undefined;
  parentEndIso: string | null | undefined;
  startIso: string;
  endIso: string;
}): BudgetEditorDateLimits {
  const parentStart = args.parentStartIso || null;
  const parentEnd = args.parentEndIso || null;
  if (!parentStart) {
    return {
      startMinIso: null,
      startMaxIso: null,
      endMinIso: null,
      endMaxIso: null,
    };
  }
  const chosenEnd = args.endIso || null;
  const chosenStart = args.startIso || null;
  return {
    startMinIso: parentStart,
    startMaxIso: earlierIso(parentEnd, chosenEnd),
    endMinIso: laterIso(parentStart, chosenStart),
    endMaxIso: parentEnd,
  };
}

/** Blank sub end inherits the category end when the category itself ends. */
export function budgetEditorEndIso(
  endIso: string,
  parentEndIso: string | null | undefined,
): string | null {
  if (endIso) return endIso;
  return parentEndIso || null;
}
