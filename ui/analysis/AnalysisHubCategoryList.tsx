/**
 * Expandable category list for Analysis hub (Variant A).
 * Newest-period amounts, largest → smallest; tap expands subcats.
 */

import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { HubCategoryRow, HubSubCategoryRow } from '@/domain/analysis';
import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  categories: HubCategoryRow[];
  /** When set, only the first N rows (e.g. hub top 5). */
  limit?: number | null;
  flow: 'expense' | 'income' | 'transfer' | 'investment';
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Body copy for the shared EmptyState card (SMS / Home language). */
  emptyText: string;
  /** Optional “View all” under the list (hub). */
  onViewAll?: () => void;
  viewAllLabel?: string;
  /**
   * Tap a parent category (leaf row, or amount when expandable) → whole-category txns.
   */
  onCategoryPress?: (category: HubCategoryRow) => void;
  /**
   * Tap a subcategory row → open transactions for that sub in the current period.
   * When omitted, sub rows are display-only.
   */
  onSubcategoryPress?: (
    category: HubCategoryRow,
    sub: HubSubCategoryRow,
  ) => void;
};

function deltaCaption(
  amountMinor: number,
  priorAmountMinor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  flow: 'expense' | 'income' | 'transfer' | 'investment',
): { text: string; color: string } | null {
  if (priorAmountMinor === 0 && amountMinor === 0) return null;
  const delta = amountMinor - priorAmountMinor;
  if (delta === 0) {
    return { text: 'vs prior —', color: colors.textMuted };
  }
  const abs = formatMoneyMinor(
    Math.abs(delta),
    currencySymbol,
    amountDisplayFormat,
  ).text;
  // Amounts are Global cash-flow signed: expense spend is negative.
  // More negative expense/investment = worse; more positive income = better.
  const up = delta > 0;
  const color =
    flow === 'transfer'
      ? colors.textMuted
      : flow === 'income'
        ? up
          ? colors.moneyPositive
          : colors.moneyNegative
        : // expense | investment: delta > 0 means less outflow (better)
          up
          ? colors.moneyPositive
          : colors.moneyNegative;
  return {
    text: `vs prior ${up ? '+' : '−'}${abs}`,
    color,
  };
}

export function AnalysisHubCategoryList({
  categories,
  limit = null,
  flow,
  currencySymbol,
  amountDisplayFormat,
  emptyText,
  onViewAll,
  viewAllLabel = 'View all categories',
  onCategoryPress,
  onSubcategoryPress,
}: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  // Hub amounts are already Global cash-flow signed from the matrix.
  const shown =
    limit == null ? categories : categories.slice(0, Math.max(0, limit));
  const hasMore =
    onViewAll != null && limit != null && categories.length > limit;

  const toggle = useCallback((categoryId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }, []);

  if (shown.length === 0) {
    return (
      <EmptyState
        icon="pie-chart-outline"
        title="No categories"
        body={emptyText}
      />
    );
  }

  return (
    <View>
      <View style={analysisPanelStyles.panel}>
        {shown.map((cat, i) => {
          const open = expanded.has(cat.categoryId);
          const hasSubs = cat.subs.length > 0;
          const delta = deltaCaption(
            cat.amountMinor,
            cat.priorAmountMinor,
            currencySymbol,
            amountDisplayFormat,
            flow,
          );
          const openCategory = onCategoryPress
            ? () => onCategoryPress(cat)
            : undefined;
          // Leaf: whole row opens sheet. Expandable: name toggles; amount opens sheet.
          const onRowPress = hasSubs
            ? () => toggle(cat.categoryId)
            : openCategory;
          return (
            <View key={cat.categoryId}>
              <AppPressable
                accessibilityRole="button"
                accessibilityState={{
                  expanded: hasSubs ? open : undefined,
                }}
                accessibilityLabel={
                  hasSubs
                    ? open
                      ? `Collapse ${cat.categoryName}`
                      : `Expand ${cat.categoryName}`
                    : openCategory
                      ? `View transactions for ${cat.categoryName}`
                      : cat.categoryName
                }
                onPress={onRowPress}
                style={[
                  styles.row,
                  i < shown.length - 1 || open ? styles.rowBorder : null,
                ]}
              >
                <Text style={styles.pos}>{i + 1}</Text>
                <View style={styles.meta}>
                  <Text style={styles.name} numberOfLines={2}>
                    {cat.categoryIcon ? `${cat.categoryIcon}  ` : ''}
                    {cat.categoryName}
                  </Text>
                  <Text style={styles.subMeta} numberOfLines={1}>
                    {hasSubs
                      ? `${cat.subs.length} subcat${cat.subs.length !== 1 ? 's' : ''}`
                      : openCategory
                        ? 'Tap for transactions'
                        : 'No subcategories'}
                    {delta ? ` · ${delta.text}` : ''}
                  </Text>
                </View>
                {hasSubs && openCategory ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel={`View all transactions for ${cat.categoryName}`}
                    onPress={openCategory}
                    hitSlop={6}
                  >
                    <MoneyText
                      minor={cat.amountMinor}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      size="md"
                      numberOfLines={1}
                      style={styles.amt}
                    />
                  </AppPressable>
                ) : (
                  <MoneyText
                    minor={cat.amountMinor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                    style={styles.amt}
                  />
                )}
                <Text style={styles.caret}>
                  {hasSubs ? (open ? '▾' : '▸') : ' '}
                </Text>
              </AppPressable>
              {open
                ? cat.subs.map((sub) => {
                    const subBody = (
                      <>
                        <Text style={styles.subIndent}>·</Text>
                        <Text style={styles.subName} numberOfLines={2}>
                          {sub.subcategoryIcon
                            ? `${sub.subcategoryIcon}  `
                            : ''}
                          {sub.subcategoryName}
                        </Text>
                        <MoneyText
                          minor={sub.amountMinor}
                          currencySymbol={currencySymbol}
                          amountDisplayFormat={amountDisplayFormat}
                          size="md"
                          numberOfLines={1}
                          style={styles.subAmt}
                        />
                      </>
                    );
                    if (!onSubcategoryPress) {
                      return (
                        <View key={sub.subcategoryId} style={styles.subRow}>
                          {subBody}
                        </View>
                      );
                    }
                    return (
                      <AppPressable
                        key={sub.subcategoryId}
                        accessibilityRole="button"
                        accessibilityLabel={`View transactions for ${sub.subcategoryName}`}
                        onPress={() => onSubcategoryPress(cat, sub)}
                        style={styles.subRow}
                      >
                        {subBody}
                      </AppPressable>
                    );
                  })
                : null}
            </View>
          );
        })}
      </View>
      {hasMore ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={viewAllLabel}
          onPress={onViewAll}
          style={styles.viewAll}
        >
          <Text style={styles.viewAllLabel}>{viewAllLabel}</Text>
        </AppPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  pos: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    width: 18,
  },
  meta: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  subMeta: {
    marginTop: space[2],
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  amt: { maxWidth: 100 },
  caret: {
    width: 14,
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    paddingLeft: space[12],
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  subIndent: {
    width: 18,
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  subName: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  subAmt: { maxWidth: 100 },
  viewAll: {
    marginTop: space[6],
    paddingVertical: space[10],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    alignItems: 'center',
  },
  viewAllLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
});
