/**
 * Cashback amount / rates lists are too heavy to paint in the same commit
 * as overlay exit or a filter change (the page looks stuck, then snaps).
 * Keep the period field + chips; swap the body for a spinner until the
 * loaded window matches the chrome.
 */

import type { AnalysisGrain, AnalysisWindow } from '@/domain/analysis';

export function analysisChromeWindowCaughtUp(
  chrome: {
    grain: AnalysisGrain;
    periodOffset: number;
    customStartIso: string | null;
    customEndIso: string | null;
  },
  window: AnalysisWindow,
): boolean {
  if (chrome.customStartIso != null && chrome.customEndIso != null) {
    return (
      window.customRange?.startIso === chrome.customStartIso &&
      window.customRange?.endIso === chrome.customEndIso
    );
  }
  return (
    window.customRange == null &&
    window.grain === chrome.grain &&
    window.periodOffset === chrome.periodOffset
  );
}

export function analysisHeavyBodyBusy(filterBusy: boolean): boolean {
  return filterBusy;
}
