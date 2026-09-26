/**
 * All-history window for the in-form Cashback rates popup.
 * Not Analysis custom-range (that cap is 360 days).
 */

import type { AnalysisWindow } from '@/domain/analysis';

export const CASHBACK_RATES_POPUP_HISTORY_START = '1970-01-01';

export function cashbackRatesPopupWindow(
  endIso: string,
): AnalysisWindow {
  const startIso = CASHBACK_RATES_POPUP_HISTORY_START;
  return {
    grain: 'year',
    periods: [
      {
        label: 'All',
        range: `${startIso} to ${endIso}`,
        startIso,
        endIso,
      },
    ],
    periodCount: 1,
    periodOffset: 0,
    customRange: { startIso, endIso },
  };
}
