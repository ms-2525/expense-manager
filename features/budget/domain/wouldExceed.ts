/**
 * Parked: would this posting push a matching leftover or sub over?
 * Unit-tested only. Do not import from Add / Edit / SMS / recurring / Excel.
 */

import { budgetBoxContaining } from './box';
import { lineMatchesCard, sliceSubIdsForParent } from './match';
import { project } from './project';
import type { BudgetProjectInput, BudgetSpendLine } from './types';

export function wouldExceedBudgets(args: {
  posting: BudgetSpendLine;
  definitions: readonly BudgetProjectInput[];
  lines: readonly BudgetSpendLine[];
  fyStartMonth: number;
  now?: Date;
}): boolean {
  const { posting, definitions, lines, fyStartMonth, now } = args;
  if (posting.type === 'income' || posting.type === 'transfer') return false;

  const linesAfter = [...lines, posting];

  for (const card of definitions) {
    if (card.flow === 'income') continue;
    const sliceSubIds = card.subcategoryId
      ? new Set<string>()
      : sliceSubIdsForParent(definitions, card.id);
    if (!lineMatchesCard(posting, card, sliceSubIds)) continue;

    const box = budgetBoxContaining(
      card.grain,
      fyStartMonth,
      posting.transactionDate,
      now,
    );
    const projected = project({
      definitions,
      lines: linesAfter,
      window: {
        grain: card.grain,
        startIso: box.startIso,
        endIso: box.endIso,
      },
    });
    const row = projected.find((item) => item.id === card.id);
    if (row?.active && row.remainingMinor < 0) return true;
  }

  return false;
}
