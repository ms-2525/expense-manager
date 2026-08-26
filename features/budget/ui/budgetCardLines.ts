/**
 * Which postings belong on a tapped Budget card (same leftover matching as fill).
 */

import {
  analysisDateInRange,
  sortAnalysisLinesByAmountDesc,
  type AnalysisLine,
} from '@/domain/analysis';
import type { DateDisplayFormat } from '@/domain/dates';

import {
  lineMatchesCard,
  lineMatchesParentEnvelope,
  type BudgetFlow,
  type BudgetGrain,
  type BudgetProjectInput,
} from '../domain';
import { budgetPeriodRangeCopy } from './budgetPeriodRange';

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
  return sortAnalysisLinesByAmountDesc(matched);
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
