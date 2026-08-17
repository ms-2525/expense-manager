/**
 * Presentation-flow copy for Analysis hub / reports.
 * Investment is presentation-only (expense + category flag) — never fall through to “expense”.
 */

import type { AnalysisFlow } from '@/domain/analysis';

/** Chip / picker title (“All”, “Expense”). */
export function analysisFlowChipLabel(flow: AnalysisFlow): string {
  if (flow === 'all') return 'All';
  if (flow === 'income') return 'Income';
  if (flow === 'transfer') return 'Transfer';
  if (flow === 'investment') return 'Investment';
  return 'Expense';
}

/** Short label for subtitles (“investment · Aug”). */
export function analysisFlowLabel(flow: AnalysisFlow): string {
  if (flow === 'all') return 'all types';
  if (flow === 'income') return 'income';
  if (flow === 'transfer') return 'transfer';
  if (flow === 'investment') return 'investment';
  return 'expense';
}

/** Plural/noun for empty states and Top transactions (“investments”). */
export function analysisFlowNoun(flow: AnalysisFlow): string {
  if (flow === 'all') return 'transactions';
  if (flow === 'income') return 'income';
  if (flow === 'transfer') return 'transfers';
  if (flow === 'investment') return 'investments';
  return 'expenses';
}

/** Zero in explanatory copy (`₹0` / `$0`) — not a formatted money amount. */
export function analysisZeroAmountCopy(currencySymbol: string): string {
  return `${currencySymbol}0`;
}
