/**
 * Merged Payees · Payment modes · Tags report.
 * One list chrome with dimension chips; rankings include “No …” buckets.
 */

import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AnalysisBreakdownDimension } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import {
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import { space } from '@/ui/theme/tokens';

import {
  AnalysisRankedList,
  rankedListItemsFromNames,
} from './AnalysisRankedList';
import type { useAnalysis } from './useAnalysis';

/** Dimension union owned by `domain/analysis` (same rows rank + open). */
export type BreakdownDimension = AnalysisBreakdownDimension;

const DIM_CHIPS: readonly FilterChipItem[] = [
  { key: 'payees', label: 'Payees', tone: 'blue' },
  { key: 'modes', label: 'Modes', tone: 'amber' },
  { key: 'tags', label: 'Tags', tone: 'green' },
];

const DIM_TITLE: Record<BreakdownDimension, string> = {
  payees: 'Payees',
  modes: 'Payment modes',
  tags: 'Tags',
};

const DIM_EMPTY: Record<BreakdownDimension, string> = {
  payees: 'No payee data in this window.',
  modes: 'No payment mode data in this window.',
  tags: 'No tag data in this window.',
};

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  /** Deep-link alias can open on a specific dimension. */
  initialDimension?: BreakdownDimension;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Tap a ranked row → that bucket’s transactions (shared Analysis sheet). */
  onFieldPress: (dimension: BreakdownDimension, name: string) => void;
};

function isBreakdownDimension(v: string): v is BreakdownDimension {
  return v === 'payees' || v === 'modes' || v === 'tags';
}

export function AnalysisBreakdownReport({
  analysis,
  initialDimension = 'payees',
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  onFieldPress,
}: Props) {
  const { state, rankedByField } = analysis;
  const [dimension, setDimension] = useState<BreakdownDimension>(
    initialDimension,
  );

  const rows = useMemo(() => {
    if (dimension === 'payees') return rankedByField.payees;
    if (dimension === 'modes') return rankedByField.modes;
    return rankedByField.tags;
  }, [dimension, rankedByField]);

  const items = useMemo(() => rankedListItemsFromNames(rows), [rows]);

  return (
    <View style={styles.wrap}>
      <FilterChipStrip
        chips={DIM_CHIPS}
        selectedKey={dimension}
        onSelect={(key) => {
          if (isBreakdownDimension(key)) setDimension(key);
        }}
        style={styles.chips}
      />
      <AnalysisRankedList
        title={DIM_TITLE[dimension]}
        subtitle={`${subtitle} · unassigned included`}
        items={items}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        flow={state.flow}
        emptyText={DIM_EMPTY[dimension]}
        onPressItem={(item) => onFieldPress(dimension, item.name)}
      />
    </View>
  );
}

/** Map legacy report ids → initial dimension (deep links). */
export function breakdownDimensionFromReportId(
  reportId: string,
): BreakdownDimension {
  if (reportId === 'modes') return 'modes';
  if (reportId === 'tags') return 'tags';
  return 'payees';
}

const styles = StyleSheet.create({
  wrap: {
    gap: space[4],
  },
  chips: {
    marginBottom: space[2],
  },
});
