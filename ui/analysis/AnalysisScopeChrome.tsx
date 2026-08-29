/**
 * Wires useAnalysis → AnalysisChrome once.
 * Tab hub, all-categories, and stack screens share this instead of re-spreading props.
 */

import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { buildAccountSelectOptions } from '@/ui/components/buildAccountSelectOptions';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { AnalysisChrome } from './AnalysisChrome';
import type { useAnalysis } from './useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  showFlow: boolean;
  /** Category chip (matrix + cash-flow calendar). */
  showCategory?: boolean;
  /** Period-count chip (“4 periods”) — last-N reports only. */
  showPeriodCount?: boolean;
  /** Shared grain + ‹ › bar. False on cash-flow calendar. */
  showPeriodField?: boolean;
  /** When false, omit All accounts (card-statement doorway). Default true. */
  showAccount?: boolean;
  /** Extra pills on the same row as All accounts (cashback rates). */
  afterChips?: ReactNode;
  omitTransferFlow?: boolean;
};

export function AnalysisScopeChrome({
  analysis,
  showFlow,
  showCategory = false,
  showPeriodCount = false,
  showPeriodField = true,
  showAccount = true,
  afterChips,
  omitTransferFlow = false,
}: Props) {
  const { state, data } = analysis;
  const accountOptions = useMemo(
    () => [
      { value: 'All accounts', label: 'All accounts' },
      ...buildAccountSelectOptions({
        accounts: data.accounts,
        groupByType: data.groupAccountsByType,
        typeOrder: data.accountTypes,
        getValue: (a) => a.name,
        getLabel: (a) => a.name,
      }),
    ],
    [data.accounts, data.groupAccountsByType, data.accountTypes],
  );
  const newestPeriodLabel = data.window.periods[0]?.label ?? '—';

  return (
    <View>
      {data.error ? <Text style={styles.error}>{data.error}</Text> : null}
      <AnalysisChrome
        grain={state.grain}
        isCustomPeriod={analysis.isCustomPeriod}
        customStartIso={state.customStartIso}
        customEndIso={state.customEndIso}
        dateDisplayFormat={data.dateDisplayFormat}
        accountName={state.accountName}
        accountOptions={accountOptions}
        flow={state.flow}
        showFlow={showFlow}
        showCategory={showCategory && state.flow !== 'transfer'}
        categoryOptions={
          showCategory && state.flow !== 'transfer'
            ? analysis.categoryFilterOptions
            : undefined
        }
        categoryId={
          showCategory && state.flow !== 'transfer'
            ? state.matrixCategoryId
            : null
        }
        onCategoryChange={
          showCategory && state.flow !== 'transfer'
            ? analysis.setMatrixCategoryId
            : undefined
        }
        showPeriodCount={showPeriodCount}
        showPeriodField={showPeriodField}
        periodCount={showPeriodCount ? state.periodCount : undefined}
        onPeriodCountChange={
          showPeriodCount ? analysis.setPeriodCount : undefined
        }
        newestPeriodLabel={newestPeriodLabel}
        windowRangeLabel={analysis.windowRangeLabel}
        periodOffset={state.periodOffset}
        canStepBack={analysis.canStepPeriodBack}
        canStepForward={analysis.canStepPeriodForward}
        onGrainChange={analysis.setGrain}
        onCustomRange={analysis.setCustomRange}
        onAccountChange={(name) => analysis.setAccount(name, data.accounts)}
        onFlowChange={analysis.setFlow}
        onStepPeriod={analysis.stepPeriodOffset}
        onResetPeriod={analysis.resetPeriodOffset}
        showAccount={showAccount}
        afterChips={afterChips}
        omitTransferFlow={omitTransferFlow}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
