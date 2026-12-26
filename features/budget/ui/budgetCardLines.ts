/**
 * Which postings belong on a tapped Budget card (same leftover matching as fill).
 * Lists are leftover matching (refunds included), not the counted walk.
 */

import {
  analysisDateInRange,
  type AnalysisLine,
} from '@/domain/analysis';
import type { DateDisplayFormat } from '@/domain/dates';

import {
  budgetRangesOverlap,
  lineMatchesCard,
  lineMatchesParentEnvelope,
  sliceSubIdsForParent,
  type BudgetFlow,
  type BudgetGrain,
  type BudgetProjectInput,
} from '../domain';
import { budgetPeriodRangeCopy } from './budgetPeriodRange';
import type { BudgetPaintCard } from './budgetPaint';

/** Locate the current paint card (parent, child, or leftover) by id. */
export function findBudgetPaintCard(
  sections: readonly {
    groups: readonly {
      parent: BudgetPaintCard;
      children: readonly BudgetPaintCard[];
    }[];
  }[],
  id: string,
): BudgetPaintCard | null {
  for (const section of sections) {
    for (const group of section.groups) {
      if (group.parent.id === id) return group.parent;
      const child = group.children.find((row) => row.id === id);
      if (child) return child;
    }
  }
  return null;
}

export type BudgetBreakupRow = {
  name: string;
  icon: string | null;
  netMinor: number;
  storedCardId: string | null;
  subcategoryId: string;
};

/** Parent and leftover open the sub-net overlay; a budgeted sub skips it. */
export function budgetCardOpensBreakup(card: {
  isLeftover: boolean;
  parentBudgetId: string | null;
}): boolean {
  return card.isLeftover || card.parentBudgetId == null;
}

export function budgetCardPressAccessibilityLabel(
  card: { isLeftover: boolean; parentBudgetId: string | null },
  name: string,
): string {
  return budgetCardOpensBreakup(card)
    ? `View ${name} breakup`
    : `View ${name} transactions`;
}

/**
 * Which card to open from a breakup row. Missing leftover paint (parent with
 * no slices) still opens the source card, filtered to that sub.
 */
export function budgetBreakupTxnTarget(args: {
  storedCardId: string | null;
  subcategoryId: string;
  sourceId: string;
  leftoverPaintId: string | null;
}): { cardId: string; subcategoryId: string | null } {
  if (args.storedCardId) {
    return { cardId: args.storedCardId, subcategoryId: null };
  }
  return {
    cardId: args.leftoverPaintId ?? args.sourceId,
    subcategoryId: args.subcategoryId,
  };
}

export function filterLinesForBudgetCard(args: {
  card: {
    id: string;
    parentBudgetId: string | null;
    isLeftover: boolean;
    clipStartIso: string | null;
    clipEndIso: string | null;
  };
  definitions: readonly BudgetProjectInput[];
  lines: readonly AnalysisLine[];
}): AnalysisLine[] {
  const { card, definitions, lines } = args;
  if (card.clipStartIso == null || card.clipEndIso == null) return [];
  const match = matchFnForCard(card, definitions);
  if (!match) return [];

  const matched: AnalysisLine[] = [];
  for (const line of lines) {
    if (
      !analysisDateInRange(
        line.transactionDate,
        card.clipStartIso,
        card.clipEndIso,
      )
    ) {
      continue;
    }
    if (!match(line)) continue;
    matched.push(line);
  }
  return sortBudgetCardLinesNewestFirst(matched);
}

/**
 * Sub-category nets for the breakup overlay. Signed form amounts (refunds
 * included). Stored slices that overlap the clip stay even at 0. Leftover
 * lists unbudgeted subs only. No-sub postings stay on Show all / leftover list.
 */
export function budgetBreakupRows(args: {
  card: {
    id: string;
    parentBudgetId: string | null;
    isLeftover: boolean;
    clipStartIso: string | null;
    clipEndIso: string | null;
  };
  definitions: readonly BudgetProjectInput[];
  lines: readonly AnalysisLine[];
  subcategories: readonly {
    id: string;
    categoryId: string;
    name: string;
    icon?: string | null;
  }[];
}): BudgetBreakupRow[] {
  const { card, definitions, lines, subcategories } = args;
  if (card.clipStartIso == null || card.clipEndIso == null) return [];
  const parent = card.isLeftover
    ? definitions.find((row) => row.id === card.parentBudgetId)
    : definitions.find((row) => row.id === card.id);
  if (!parent || parent.subcategoryId) return [];

  const sliced = sliceSubIdsForParent(definitions, parent.id);
  const netBySub = new Map<string, number>();
  for (const line of lines) {
    if (
      !analysisDateInRange(
        line.transactionDate,
        card.clipStartIso,
        card.clipEndIso,
      )
    ) {
      continue;
    }
    if (!lineMatchesParentEnvelope(line, parent)) continue;
    if (line.subcategoryId == null) continue;
    netBySub.set(
      line.subcategoryId,
      (netBySub.get(line.subcategoryId) ?? 0) + line.amountMinor,
    );
  }

  const rows: BudgetBreakupRow[] = [];
  if (!card.isLeftover) {
    for (const def of definitions) {
      if (def.parentBudgetId !== parent.id || !def.subcategoryId) continue;
      if (
        !budgetRangesOverlap(
          def.startIso,
          def.endIso,
          card.clipStartIso,
          card.clipEndIso,
        )
      ) {
        continue;
      }
      const sub = subcategories.find((row) => row.id === def.subcategoryId);
      rows.push({
        name: sub?.name ?? def.name,
        icon: sub?.icon ?? null,
        netMinor: netBySub.get(def.subcategoryId) ?? 0,
        storedCardId: def.id,
        subcategoryId: def.subcategoryId,
      });
    }
  }
  for (const sub of subcategories) {
    if (sub.categoryId !== parent.categoryId) continue;
    if (sliced.has(sub.id)) continue;
    if (!netBySub.has(sub.id)) continue;
    rows.push({
      name: sub.name,
      icon: sub.icon ?? null,
      netMinor: netBySub.get(sub.id) ?? 0,
      storedCardId: null,
      subcategoryId: sub.id,
    });
  }
  return rows;
}

/** Newest civil date first; same-day order is stable (not amount-desc). */
function sortBudgetCardLinesNewestFirst(
  lines: readonly AnalysisLine[],
): AnalysisLine[] {
  return lines.slice().sort((a, b) => {
    return b.transactionDate.localeCompare(a.transactionDate);
  });
}

/** Leftover is derived — list leftover postings, never open the editor. */
export function budgetCardShowsEdit(card: { isLeftover: boolean }): boolean {
  return !card.isLeftover;
}

export function budgetCardSheetSubtitle(args: {
  flow: BudgetFlow;
  grain: BudgetGrain;
  startIso: string;
  endIso: string;
  dateFormat: DateDisplayFormat;
}): string {
  const flowLabel =
    args.flow === 'expense'
      ? 'Expense'
      : args.flow === 'income'
        ? 'Income'
        : 'Investment';
  return `${flowLabel} · ${budgetPeriodRangeCopy(
    args.startIso,
    args.endIso,
    args.dateFormat,
    args.grain,
  )} · All accounts`;
}

function matchFnForCard(
  card: {
    id: string;
    parentBudgetId: string | null;
    isLeftover: boolean;
  },
  definitions: readonly BudgetProjectInput[],
): ((line: AnalysisLine) => boolean) | null {
  if (card.isLeftover) {
    const parent = definitions.find((row) => row.id === card.parentBudgetId);
    if (!parent) return null;
    return (line) => lineMatchesCard(line, parent, definitions);
  }
  const def = definitions.find((row) => row.id === card.id);
  if (!def) return null;
  if (def.subcategoryId) {
    return (line) => lineMatchesCard(line, def, definitions);
  }
  return (line) => lineMatchesParentEnvelope(line, def);
}
