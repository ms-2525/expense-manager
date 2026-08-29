/**
 * Card statement → Analysis Cashback rates (this card + cycle window).
 * Same stack report as the gallery tile; scope chips stay locked.
 */

import type { Href } from 'expo-router';

import { analysisReportHref } from '@/ui/analysis/analysisRoutes';

export function cardStatementCashbackRatesHref(input: {
  accountId: string;
  accountName: string;
  startIso: string;
  endIso: string;
}): Href {
  return analysisReportHref(
    'cashback-rates',
    {
      grain: 'month',
      accountId: input.accountId,
      accountName: input.accountName,
      flow: 'all',
      periodCount: 1,
      periodOffset: 0,
      customStartIso: input.startIso,
      customEndIso: input.endIso,
      matrixCategoryId: null,
    },
    { lockScope: true },
  );
}
