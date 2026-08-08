/**
 * Transaction drill sheet for Analysis hub Top categories / All categories.
 * Subcategory tap → lines in the newest period, sorted largest → smallest.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  filterAnalysisLinesForCategoryPeriod,
  sortAnalysisLinesByAmountDesc,
  type AnalysisLine,
  type HubCategoryRow,
  type HubSubCategoryRow,
} from '@/domain/analysis';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

const SHEET_LIMIT = 40;

type SheetState = {
  visible: boolean;
  title: string;
  subtitle: string;
  transactions: AnalysisLine[];
};

const EMPTY_SHEET: SheetState = {
  visible: false,
  title: '',
  subtitle: '',
  transactions: [],
};

export function useAnalysisHubTransactionSheet(analysis: AnalysisApi) {
  const router = useRouter();
  const { state, data, scopedLines } = analysis;
  const [sheet, setSheet] = useState<SheetState>(EMPTY_SHEET);

  const openSubcategory = useCallback(
    (category: HubCategoryRow, sub: HubSubCategoryRow) => {
      const period = data.window.periods[0];
      if (!period) return;
      const matching = filterAnalysisLinesForCategoryPeriod(scopedLines, {
        flow: state.flow,
        categoryId: category.categoryId,
        subcategoryId: sub.subcategoryId,
        startIso: period.startIso,
        endIso: period.endIso,
      });
      const scopeName = state.accountName || 'All accounts';
      setSheet({
        visible: true,
        title: `${category.categoryName} · ${sub.subcategoryName}`,
        subtitle: `${state.flow} · ${period.label} · ${scopeName} · by amount`,
        transactions: sortAnalysisLinesByAmountDesc(matching).slice(
          0,
          SHEET_LIMIT,
        ),
      });
    },
    [data.window.periods, scopedLines, state.flow, state.accountName],
  );

  const closeSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: false }));
  }, []);

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}` as Href);
    },
    [router],
  );

  return {
    sheet,
    openSubcategory,
    closeSheet,
    openTransaction,
    currencySymbol: data.currencySymbol,
    amountDisplayFormat: data.amountDisplayFormat,
    dateDisplayFormat: data.dateDisplayFormat,
  };
}
