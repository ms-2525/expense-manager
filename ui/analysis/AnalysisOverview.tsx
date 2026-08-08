/**
 * Analysis hub body (Variant A) — expandable top categories + no metric cards.
 * Reports gallery is rendered by the tab screen after this section.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { HubCategoryRow, HubSubCategoryRow } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { Subtext } from '@/ui/components/Subtext';
import { space, textStyles } from '@/ui/theme/tokens';

import { AnalysisHubCategoryList } from './AnalysisHubCategoryList';

const HUB_TOP_LIMIT = 5;

type Props = {
  categories: HubCategoryRow[];
  flow: 'expense' | 'income' | 'transfer';
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  periodLabel: string;
  periodRange: string;
  onViewAllCategories: () => void;
  /** Tap a subcategory → open its transactions for this period. */
  onSubcategoryPress?: (
    category: HubCategoryRow,
    sub: HubSubCategoryRow,
  ) => void;
};

export function AnalysisOverview({
  categories,
  flow,
  currencySymbol,
  amountDisplayFormat,
  periodLabel,
  periodRange,
  onViewAllCategories,
  onSubcategoryPress,
}: Props) {
  const flowLabel =
    flow === 'income' ? 'income' : flow === 'transfer' ? 'transfer' : 'expense';

  return (
    <View style={styles.container}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Top categories</Text>
        <Subtext>
          {flowLabel} · {periodLabel}
          {periodRange ? ` · ${periodRange}` : ''}
        </Subtext>
      </View>
      <AnalysisHubCategoryList
        categories={categories}
        limit={HUB_TOP_LIMIT}
        flow={flow}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        emptyText={`No ${flowLabel} categories in this period. Change the period or account, or add transactions.`}
        onViewAll={onViewAllCategories}
        onSubcategoryPress={onSubcategoryPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space[6],
    marginTop: space[4],
  },
  sectionHead: {
    gap: space[2],
  },
  sectionTitle: {
    ...textStyles.titleAboveSubtext,
  },
});
