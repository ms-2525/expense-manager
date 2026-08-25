/**
 * Project budget cards for one visible time box.
 * Fill / leftover / remaining / 90% close use integer minor units only.
 */

import { analysisDateInRange } from '@/domain/analysis';

import {
  fillAmountMinor,
  lineMatchesCard,
  sliceSubIdsForParent,
} from './match';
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

function spendTone(spentMinor: number, fillAmountMinor: number): BudgetBarTone {
  if (spentMinor > fillAmountMinor) return 'over';
  if (fillAmountMinor > 0 && spentMinor * 10 >= fillAmountMinor * 9) {
    return 'close';
  }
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

function percentOf(spentMinor: number, fillAmountMinor: number): number {
  if (fillAmountMinor > 0) {
    return Math.floor((spentMinor * 100) / fillAmountMinor);
  }
  return spentMinor > 0 ? 100 : 0;
}

export function project(args: {
  definitions: readonly BudgetProjectInput[];
  lines: readonly BudgetSpendLine[];
  window: BudgetWindow;
}): BudgetProjection[] {
  const { definitions, lines, window } = args;

  return definitions.map((card) => {
    const totalAmountMinor = card.amountMinor;
    const fill = fillAmountMinor(card, definitions);
    const clip = cardOverlapsWindow(card, window);
    if (!clip) {
      return {
        id: card.id,
        categoryId: card.categoryId,
        flow: card.flow,
        name: card.name,
        parentBudgetId: card.parentBudgetId,
        grain: card.grain,
        active: false,
        spentMinor: 0,
        fillAmountMinor: fill,
        totalAmountMinor,
        remainingMinor: fill,
        percent: null,
        tone: null,
        startIso: card.startIso,
        endIso: card.endIso,
        clipStartIso: null,
        clipEndIso: null,
      };
    }

    const sliceSubIds = card.subcategoryId
      ? new Set<string>()
      : sliceSubIdsForParent(definitions, card.id);

    let spentMinor = 0;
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
      if (!lineMatchesCard(line, card, sliceSubIds)) continue;
      spentMinor += line.amountMinor;
    }

    return {
      id: card.id,
      categoryId: card.categoryId,
      flow: card.flow,
      name: card.name,
      parentBudgetId: card.parentBudgetId,
      grain: card.grain,
      active: true,
      spentMinor,
      fillAmountMinor: fill,
      totalAmountMinor,
      remainingMinor: fill - spentMinor,
      percent: percentOf(spentMinor, fill),
      tone: barTone(card.flow, spentMinor, fill),
      startIso: card.startIso,
      endIso: card.endIso,
      clipStartIso: clip.clipStartIso,
      clipEndIso: clip.clipEndIso,
    };
  });
}
