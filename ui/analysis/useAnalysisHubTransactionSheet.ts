/**
 * Transaction drill sheet for Analysis hub Top categories / All categories.
 * Category or subcategory tap → lines in the newest period, largest → smallest.
 * Pass the full sorted list — `AnalysisTransactionSheet` pages (do not slice).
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
import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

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

  const openPeriodSheet = useCallback(
    (
      title: string,
      categoryId: string,
      subcategoryId: string | null | undefined,
    ) => {
      const period = data.window.periods[0];
      if (!period) return;
      const matching = filterAnalysisLinesForCategoryPeriod(scopedLines, {
        flow: state.flow,
        categoryId,
        subcategoryId: subcategoryId ?? null,
        startIso: period.startIso,
        endIso: period.endIso,
      });
      const scopeName = state.accountName || 'All accounts';
      setSheet({
        visible: true,
        title,
        subtitle: `${analysisFlowLabel(state.flow)} · ${period.label} · ${scopeName} · by amount`,
        transactions: sortAnalysisLinesByAmountDesc(matching),
      });
    },
    [data.window.periods, scopedLines, state.flow, state.accountName],
  );

  /** Whole category (all subs + unsubbed) for the newest period. */
  const openCategory = useCallback(
    (category: HubCategoryRow) => {
      openPeriodSheet(category.categoryName, category.categoryId, null);
    },
    [openPeriodSheet],
  );

  const openSubcategory = useCallback(
    (category: HubCategoryRow, sub: HubSubCategoryRow) => {
      openPeriodSheet(
        `${category.categoryName} · ${sub.subcategoryName}`,
        category.categoryId,
        sub.subcategoryId,
      );
    },
    [openPeriodSheet],
  );

  const closeSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: false }));
  }, []);

  const reopenSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: true }));
  }, []);

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}` as Href);
    },
    [router],
  );

  return {
    sheet,
    openCategory,
    openSubcategory,
    closeSheet,
    reopenSheet,
    openTransaction,
    currencySymbol: data.currencySymbol,
    amountDisplayFormat: data.amountDisplayFormat,
    dateDisplayFormat: data.dateDisplayFormat,
  };
}
