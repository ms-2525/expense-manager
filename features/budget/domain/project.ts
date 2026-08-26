/**
 * Project budget cards for one visible time box.
 * Fill / leftover / remaining / spend 75–90 tones use integer minor units only.
 * Parent fill is the typed amount. Leftover is a derived inner card.
 */

import { analysisDateInRange } from '@/domain/analysis';

import {
  fillAmountMinor,
  leftoverCardId,
  lineMatchesCard,
  lineMatchesParentEnvelope,
  parentHasSliceRows,
} from './match';
import {
  addNestedSpentIfInRange,
  budgetPaceRows,
  emptyNestedSpentMinor,
} from './pace';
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
    clip: { clipStartIso: string; clipEndIso: string } | null;
    todayIso: string | undefined;
    nestedSpentMinor: ReturnType<typeof emptyNestedSpentMinor>;
  },
): BudgetProjection {
  const active = args.clip != null;
  const spentMinor = active ? args.spentMinor : 0;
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
          clipStartIso: args.clip?.clipStartIso ?? null,
          clipEndIso: args.clip?.clipEndIso ?? null,
          todayIso: args.todayIso,
          nestedSpentMinor: args.nestedSpentMinor,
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

    let spentMinor = 0;
    let leftoverSpentMinor = 0;
    const nestedSpent = emptyNestedSpentMinor();
    const leftoverNestedSpent = emptyNestedSpentMinor();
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
          spentMinor += line.amountMinor;
          if (todayIso) {
            addNestedSpentIfInRange(
              nestedSpent,
              line.transactionDate,
              line.amountMinor,
              todayIso,
              clip.clipStartIso,
              clip.clipEndIso,
            );
          }
          continue;
        }
        if (!lineMatchesParentEnvelope(line, card)) continue;
        spentMinor += line.amountMinor;
        if (todayIso) {
          addNestedSpentIfInRange(
            nestedSpent,
            line.transactionDate,
            line.amountMinor,
            todayIso,
            clip.clipStartIso,
            clip.clipEndIso,
          );
        }
        if (hasSlices && lineMatchesCard(line, card, definitions)) {
          leftoverSpentMinor += line.amountMinor;
          if (todayIso) {
            addNestedSpentIfInRange(
              leftoverNestedSpent,
              line.transactionDate,
              line.amountMinor,
              todayIso,
              clip.clipStartIso,
              clip.clipEndIso,
            );
          }
        }
      }
    }

    out.push(
      projectionFor(card, {
        id: card.id,
        name: card.name,
        parentBudgetId: card.parentBudgetId,
        isLeftover: false,
        fill,
        spentMinor,
        clip,
        todayIso,
        nestedSpentMinor: nestedSpent,
      }),
    );

    if (!hasSlices) continue;
    out.push(
      projectionFor(card, {
        id: leftoverCardId(card.id),
        name: LEFTOVER_SLICE_NAME,
        parentBudgetId: card.id,
        isLeftover: true,
        fill: fillAmountMinor(card, definitions, window),
        spentMinor: leftoverSpentMinor,
        clip,
        todayIso,
        nestedSpentMinor: leftoverNestedSpent,
      }),
    );
  }

  return out;
}
