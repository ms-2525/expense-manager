/**
 * Presentation-flow copy for Analysis hub / reports.
 * Investment is presentation-only (expense + category flag) — never fall through to “expense”.
 */

import type { AnalysisFlow } from '@/domain/analysis';

/** Short label for subtitles (“investment · Aug”). */
export function analysisFlowLabel(flow: AnalysisFlow): string {
  if (flow === 'income') return 'income';
  if (flow === 'transfer') return 'transfer';
  if (flow === 'investment') return 'investment';
  return 'expense';
}

/** Plural/noun for empty states and Top transactions (“investments”). */
export function analysisFlowNoun(flow: AnalysisFlow): string {
  if (flow === 'income') return 'income';
  if (flow === 'transfer') return 'transfers';
  if (flow === 'investment') return 'investments';
  return 'expenses';
}
