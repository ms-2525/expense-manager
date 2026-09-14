/**
 * Flow → solid money colour (matrix header dot, heat, trend line).
 * One owner so every flow-coloured Analysis surface stays in sync.
 * Tokens only — never a local hex.
 */

import type { AnalysisFlow } from '@/domain/analysis';
import { colors, moneyFlow } from '@/ui/theme/tokens';

export function analysisFlowSolid(flow: AnalysisFlow): string {
  if (flow === 'income') return moneyFlow.income.solid;
  if (flow === 'transfer') return moneyFlow.transfer.solid;
  if (flow === 'investment') return colors.accentOrange;
  if (flow === 'all') return colors.primaryInk;
  return moneyFlow.expense.solid;
}
