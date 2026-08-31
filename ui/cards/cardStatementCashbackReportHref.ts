/**
 * Card statement → Analysis Cashback reports (this card + cycle window).
 * Same stack reports as gallery tiles; scope chips stay locked.
 */

import type { Href } from 'expo-router';

import { analysisReportHref } from '@/ui/analysis/analysisRoutes';

export type CardStatementCashbackReportScope = {
  accountId: string;
  accountName: string;
  startIso: string;
  endIso: string;
};

export function cardStatementCashbackReportHref(
  reportId: 'cashback' | 'cashback-rates',
  input: CardStatementCashbackReportScope,
): Href {
  return analysisReportHref(
    reportId,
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
