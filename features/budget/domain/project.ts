/**
 * Project budget cards for one visible time box.
 * Fill / leftover / remaining / spend 75–90 tones use integer minor units only.
 * Parent fill is the typed amount. Counted spend is fill-walked and never
 * below 0. Remaining = fill minus counted spend and may be negative (Over by).
 * Leftover is a derived inner card. When leftover fill is
 * ₹0, parent counted follows budgeted slices only.
 */

import { analysisDateInRange } from '@/domain/analysis';

import {
  budgetShowsLeftoverInnerCard,
  fillAmountMinor,
  leftoverCardId,
  lineMatchesAnyBudgetedSlice,
  lineMatchesCard,
  lineMatchesParentEnvelope,
  parentHasSliceRows,
  parentSpentFollowsBudgetedSlicesOnly,
} from './match';
import { budgetPaceRows } from './pace';
import type {
  BudgetBarTone,
  BudgetFlow,
  BudgetProjectInput,
  BudgetProjection,
  BudgetSpendLine,
  BudgetWindow,
} from './types';

function maxIso(a: string, b: string): string {
  return a >= b ? a : b;
}

function minIso(a: string, b: string): string {
  return a <= b ? a : b;
}

function cardOverlapsWindow(
  card: BudgetProjectInput,
  window: BudgetWindow,
): { clipStartIso: string; clipEndIso: string } | null {
  if (card.startIso > window.endIso) return null;
  if (card.endIso != null && card.endIso < window.startIso) return null;
  const clipStartIso = maxIso(window.startIso, card.startIso);
  const clipEndIso = minIso(window.endIso, card.endIso ?? window.endIso);
  if (clipStartIso > clipEndIso) return null;
  return { clipStartIso, clipEndIso };
}

function percentOf(spentMinor: number, fillAmountMinor: number): number {
  if (fillAmountMinor > 0) {
    return Math.floor((spentMinor * 100) / fillAmountMinor);
  }
  return spentMinor > 0 ? 100 : 0;
}

/** Expense / investment: green < 75, amber 75–90, red after 90, darker red over cap. */
function spendTone(spentMinor: number, fillAmountMinor: number): BudgetBarTone {
  if (spentMinor > fillAmountMinor) return 'exceeded';
  const pct = percentOf(spentMinor, fillAmountMinor);
  if (pct > 90) return 'over';
  if (pct >= 75) return 'close';
  return 'under';
}

function incomeTone(
  spentMinor: number,
  fillAmountMinor: number,
): BudgetBarTone {
  if (spentMinor >= fillAmountMinor) return 'cleared';
  if (fillAmountMinor > 0 && spentMinor * 10 >= fillAmountMinor * 9) {
    return 'close';
  }
  return 'behind';
}

function barTone(flow: BudgetFlow, spentMinor: number, fill: number): BudgetBarTone {
  return flow === 'income'
    ? incomeTone(spentMinor, fill)
    : spendTone(spentMinor, fill);
}

function compareSpendLines(a: BudgetSpendLine, b: BudgetSpendLine): number {
  if (a.transactionDate < b.transactionDate) return -1;
  if (a.transactionDate > b.transactionDate) return 1;
  if (a.transactionId < b.transactionId) return -1;
  if (a.transactionId > b.transactionId) return 1;
  return 0;
}

/** Running counted spend never goes below 0. Extra credit does not enlarge the envelope. */
function walkCounted(lines: readonly BudgetSpendLine[]): {
  spentMinor: number;
  rawNetMinor: number;
} {
  const ordered = lines.slice().sort(compareSpendLines);
  let counted = 0;
  let rawNet = 0;
  for (const line of ordered) {
    rawNet += line.amountMinor;
    counted = Math.max(0, counted + line.amountMinor);
  }
  return { spentMinor: counted, rawNetMinor: rawNet };
}

const LEFTOVER_SLICE_NAME = 'All other sub-categories';

function projectionFor(
  card: BudgetProjectInput,
  args: {
    id: string;
    name: string;
    parentBudgetId: string | null;
    isLeftover: boolean;
    fill: number;
    spentMinor: number;
    rawNetMinor: number;
    clip: { clipStartIso: string; clipEndIso: string } | null;
    todayIso: string | undefined;
  },
): BudgetProjection {
  const active = args.clip != null;
  const spentMinor = active ? args.spentMinor : 0;
  const rawNetMinor = active ? args.rawNetMinor : 0;
  const remainingMinor = args.fill - spentMinor;
  return {
    id: args.id,
    categoryId: card.categoryId,
    flow: card.flow,
    name: args.name,
    parentBudgetId: args.parentBudgetId,
    grain: card.grain,
    active,
    isLeftover: args.isLeftover,
    spentMinor,
    rawNetMinor,
    fillAmountMinor: args.fill,
    totalAmountMinor: args.fill,
    remainingMinor,
    percent: active ? percentOf(spentMinor, args.fill) : null,
    tone: active ? barTone(card.flow, spentMinor, args.fill) : null,
    startIso: card.startIso,
    endIso: card.endIso,
    clipStartIso: args.clip?.clipStartIso ?? null,
    clipEndIso: args.clip?.clipEndIso ?? null,
    pace: args.todayIso
      ? budgetPaceRows({
          grain: card.grain,
          active,
          fillAmountMinor: args.fill,
          remainingMinor,
          countedSpentMinor: spentMinor,
          clipStartIso: args.clip?.clipStartIso ?? null,
          clipEndIso: args.clip?.clipEndIso ?? null,
          todayIso: args.todayIso,
        })
      : [],
  };
}

export function project(args: {
  definitions: readonly BudgetProjectInput[];
  lines: readonly BudgetSpendLine[];
  window: BudgetWindow;
  todayIso?: string;
}): BudgetProjection[] {
  const { definitions, lines, window, todayIso } = args;
  const out: BudgetProjection[] = [];

  for (const card of definitions) {
    const isSlice = card.subcategoryId != null;
    const fill = card.amountMinor;
    const clip = cardOverlapsWindow(card, window);
    const hasSlices = !isSlice && parentHasSliceRows(definitions, card.id);

    const leftoverFill = hasSlices
      ? fillAmountMinor(card, definitions, clip ? window : undefined)
      : 0;
    const spentFromSlicesOnly = parentSpentFollowsBudgetedSlicesOnly(
      hasSlices,
      leftoverFill,
    );

    const matching: BudgetSpendLine[] = [];
    const leftoverMatching: BudgetSpendLine[] = [];
    if (clip) {
      for (const line of lines) {
        if (
          !analysisDateInRange(
            line.transactionDate,
            clip.clipStartIso,
            clip.clipEndIso,
          )
        ) {
          continue;
        }
        if (isSlice) {
          if (!lineMatchesCard(line, card, definitions)) continue;
          matching.push(line);
          continue;
        }
        if (spentFromSlicesOnly) {
          if (!lineMatchesAnyBudgetedSlice(line, card, definitions)) continue;
          matching.push(line);
          continue;
        }
        if (!lineMatchesParentEnvelope(line, card)) continue;
        matching.push(line);
        if (hasSlices && lineMatchesCard(line, card, definitions)) {
          leftoverMatching.push(line);
        }
      }
    }

    const counted = walkCounted(matching);
    out.push(
      projectionFor(card, {
        id: card.id,
        name: card.name,
        parentBudgetId: card.parentBudgetId,
        isLeftover: false,
        fill,
        spentMinor: counted.spentMinor,
        rawNetMinor: counted.rawNetMinor,
        clip,
        todayIso,
      }),
    );

    if (!hasSlices) continue;
    if (!budgetShowsLeftoverInnerCard(leftoverFill)) continue;
    const leftoverCounted = walkCounted(leftoverMatching);
    out.push(
      projectionFor(card, {
        id: leftoverCardId(card.id),
        name: LEFTOVER_SLICE_NAME,
        parentBudgetId: card.id,
        isLeftover: true,
        fill: leftoverFill,
        spentMinor: leftoverCounted.spentMinor,
        rawNetMinor: leftoverCounted.rawNetMinor,
        clip,
        todayIso,
      }),
    );
  }

  return out;
}
