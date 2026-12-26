/**
 * Full-page Analysis drill transaction list.
 * Rebuilds the same query tap from route params on its own latest load.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatIsoForDisplay } from '@/domain/dates';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';

import { parseAnalysisDrillParams } from './analysisDrillRoute';
import { analysisSheetPaintFromQuery } from './analysisTransactionSheetQuery';
import { TransactionDrillPage } from './TransactionDrillPage';
import { useAnalysis } from './useAnalysis';
import { analysisSheetLineCtxFromAnalysis } from './useAnalysisTransactionSheet';

type Props = {
  raw: Record<string, string | string[] | undefined>;
};

export function AnalysisDrillTransactionsScreen({ raw }: Props) {
  const navigation = useNavigation();
  const router = useRouter();
  const parsed = useMemo(() => parseAnalysisDrillParams(raw), [raw]);

  const analysis = useAnalysis({
    mode: parsed?.mode ?? 'overview',
    reportId: parsed?.reportId ?? null,
    focusAccountId: parsed?.focusAccountId ?? null,
    focusAccountName: parsed?.focusAccountName ?? null,
    lockScope: parsed?.lockScope === true,
    seed: parsed?.seed,
    loadEnabled: parsed != null,
  });

  const lineCtx = useMemo(
    () => analysisSheetLineCtxFromAnalysis(analysis),
    [analysis],
  );
  const paint = useMemo(
    () => analysisSheetPaintFromQuery(parsed?.query ?? null, lineCtx),
    [lineCtx, parsed],
  );

  const headerTitle = useMemo(() => {
    if (!parsed) return 'Transactions';
    const iso = paint.titleDateIso;
    if (iso != null && iso.length >= 10) {
      return formatIsoForDisplay(iso, analysis.data.dateDisplayFormat, {
        withWeekday: true,
      });
    }
    return paint.title;
  }, [
    analysis.data.dateDisplayFormat,
    paint.title,
    paint.titleDateIso,
    parsed,
  ]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: headerTitle });
  }, [headerTitle, navigation]);

  if (!parsed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="receipt-outline"
            title="Transactions not found"
            body="Open a category or report again."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const paintState = listRefreshPaint({
    loading: analysis.data.loading,
    error: analysis.data.error,
    rowCount: analysis.data.accounts.length,
  });

  if (paintState === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <LoadingCenter />
      </Screen>
    );
  }

  if (paintState === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load transactions"
            body={analysis.data.error ?? 'Could not load transactions.'}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <TransactionDrillPage
      title={paint.title}
      titleDateIso={paint.titleDateIso}
      subtitle={paint.subtitle}
      currencySymbol={analysis.data.currencySymbol}
      amountDisplayFormat={analysis.data.amountDisplayFormat}
      dateDisplayFormat={analysis.data.dateDisplayFormat}
      accountFilterId={
        parsed.mode === 'overview' ? null : analysis.state.accountId
      }
      transactions={paint.transactions}
      error={analysis.data.error}
      onPressTransaction={(transactionId) =>
        router.push(`/transactions/${transactionId}` as Href)
      }
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
