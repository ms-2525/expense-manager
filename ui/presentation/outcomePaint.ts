/**
 * Success / fail screen chrome (restore + Excel import).
 * Same money-polarity washes as income (green) / expense (red).
 * Do not invent a third wash.
 */

import { colors, moneyFlow } from '@/ui/theme/tokens';

export type OutcomeKind = 'success' | 'failed';

export function outcomeWash(outcome: OutcomeKind): string {
  return outcome === 'success'
    ? moneyFlow.income.screenTint
    : moneyFlow.expense.screenTint;
}

export function outcomeTitleColor(outcome: OutcomeKind): string {
  return outcome === 'success'
    ? colors.moneyPositive
    : colors.moneyNegative;
}
