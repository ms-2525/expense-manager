/**
 * Cashback report — % summary (count + ₹ on one line) + date-wise list.
 * Signed cashback under each amount (shared ledger card). Tap a % row to filter.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  analysisFormToCashflowDisplayMinor,
  cashbackReportRateKey,
  filterCashbackReport,
  formatCashbackReportRateLabel,
  type CashbackReport,
  type CashbackReportRateKey,
} from '@/domain/analysis';
import { type DateDisplayFormat } from '@/domain/dates';
import {
  formatMoneyMinor,
  globalListDayTotalsFromSignedRows,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionHeader } from '@/ui/components/LedgerDaySectionHeader';
import { LedgerTxnRows } from '@/ui/components/LedgerDaySectionList';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';
import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetCountLabel,
  analysisSheetHasMore,
  analysisSheetNextLimit,
  analysisSheetVisibleLimit,
} from './analysisSheetPaging';

type Props = {
  report: CashbackReport;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  windowRangeLabel: string;
  accountFilterId?: string | null;
  selectedRates: readonly CashbackReportRateKey[];
  onSelectedRatesChange: (next: CashbackReportRateKey[]) => void;
  onPressLine: (transactionId: string) => void;
};

export function AnalysisCashbackReport({
  report,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  windowRangeLabel,
  accountFilterId = null,
  selectedRates,
  onSelectedRatesChange,
  onPressLine,
}: Props) {
  const visible = useMemo(
    () => filterCashbackReport(report, selectedRates),
    [report, selectedRates],
  );
  const [visibleLimit, setVisibleLimit] = useState(ANALYSIS_SHEET_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(ANALYSIS_SHEET_PAGE_SIZE);
  }, [visible.rows]);

  const total = visible.rows.length;
  const limit = analysisSheetVisibleLimit(total, visibleLimit);
  const pageRows = visible.rows.slice(0, limit);
  const hasMore = analysisSheetHasMore(limit, total);
  const countLabel = analysisSheetCountLabel(limit, total);

  const loadMore = useCallback(() => {
    setVisibleLimit((current) => analysisSheetNextLimit(current, total));
  }, [total]);

  const soleRate =
    selectedRates.length === 1 ? selectedRates[0] : null;

  const dayTotals = useMemo(
    () =>
      globalListDayTotalsFromSignedRows(
        visible.rows.map((row) => ({
          transactionDate: row.line.transactionDate,
          type: row.line.type,
          amountMinor: analysisFormToCashflowDisplayMinor(
            row.line.type,
            row.line.amountMinor,
          ),
          categoryIsInvestment: row.line.categoryIsInvestment,
        })),
      ),
    [visible.rows],
  );

  const cashbackByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of visible.rows) {
      const d = row.line.transactionDate;
      map.set(d, (map.get(d) ?? 0) + row.cashbackMinor);
    }
    return map;
  }, [visible.rows]);

  const daySections = useMemo(
    () =>
      buildDaySections(
        pageRows.map((row) => ({
          ...row,
          id: row.line.transactionId,
          transactionDate: row.line.transactionDate,
        })),
        dayTotals,
        dateDisplayFormat,
      ).map((section) => ({
        ...section,
        cashbackMinor: cashbackByDay.get(section.dateIso) ?? 0,
      })),
    [pageRows, dayTotals, dateDisplayFormat, cashbackByDay],
  );

  const ratedCount = visible.rows.filter(
    (r) => r.percentBp != null && r.percentBp > 0,
  ).length;
  const zeroCount = visible.rows.filter((r) => r.percentBp === 0).length;
  const noneCount = visible.rows.filter((r) => r.percentBp == null).length;

  function onPressRate(key: CashbackReportRateKey) {
    if (soleRate === key) {
      onSelectedRatesChange([]);
      return;
    }
    onSelectedRatesChange([key]);
  }

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Cashback"
        subtitle={`${windowRangeLabel} · net earn · newest date first`}
      />

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total cashback (net)</Text>
        <MoneyText
          minor={visible.totalCashbackMinor}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          size="lg"
          numberOfLines={1}
          style={styles.totalAmount}
        />
        <Text style={styles.totalMeta}>
          {visible.txnCount === 0
            ? 'No transactions in this filter'
            : `${visible.txnCount} txn${visible.txnCount !== 1 ? 's' : ''} · ${ratedCount} with a % · ${zeroCount} at 0% · ${noneCount} with no rate`}
        </Text>
      </View>

      {report.byRate.length > 0 ? (
        <View style={analysisPanelStyles.panel}>
          <View style={styles.panelHead}>
            <Text style={styles.headMeta}>
              By rate · tap to filter the list
              {visible.byRate.length > 1
                ? ` · ${visible.byRate.length} rates`
                : ''}
            </Text>
          </View>
          {visible.byRate.map((rate, i) => {
            const key = cashbackReportRateKey(rate.percentBp);
            const selected = soleRate === key;
            const earnText =
              rate.percentBp == null
                ? '—'
                : formatMoneyMinor(
                    rate.cashbackMinor,
                    currencySymbol,
                    amountDisplayFormat,
                  ).text;
            return (
              <AppPressable
                key={String(key)}
                onPress={() => onPressRate(key)}
                style={[
                  styles.rateRow,
                  i < visible.byRate.length - 1 && styles.rateRowBorder,
                  selected && styles.rateRowSel,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${formatCashbackReportRateLabel(key)}, ${rate.txnCount} transactions`}
              >
                <Text style={styles.pos}>{i + 1}</Text>
                <View style={styles.rateMeta}>
                  <View style={styles.nameRow}>
                    <Text style={styles.rateName} numberOfLines={1}>
                      {formatCashbackReportRateLabel(key)}
                    </Text>
                    <Text style={styles.cnt}>
                      {rate.txnCount} txn{rate.txnCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.rateAmount,
                    rate.cashbackMinor === 0 && styles.rateAmountZero,
                    rate.cashbackMinor < 0 && styles.rateAmountNeg,
                  ]}
                  numberOfLines={1}
                >
                  {earnText}
                </Text>
              </AppPressable>
            );
          })}
        </View>
      ) : null}

      {visible.rows.length === 0 ? (
        <EmptyState
          icon="gift-outline"
          title="No cashback"
          body="No transactions in this window for the account, type, and cashback filter."
        />
      ) : (
        <View style={styles.txnList}>
          <Text style={styles.txnListHead}>Transactions · by date</Text>
          {countLabel ? (
            <Text style={styles.txnListCount}>{countLabel}</Text>
          ) : null}
          <View style={styles.txnListBleed}>
            {daySections.map((section) => (
              <View key={section.key}>
                <LedgerDaySectionHeader
                  title={section.title}
                  totals={section.totals}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  cashbackMinor={section.cashbackMinor}
                />
                <LedgerTxnRows
                  items={section.data}
                  keyExtractor={(row) => row.line.transactionId}
                  renderItem={(row) => (
                    <GlobalTransactionLedgerCard
                      item={analysisLineToLedgerCard(
                        row.line,
                        accountFilterId,
                      )}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      onPress={() => onPressLine(row.line.transactionId)}
                    />
                  )}
                />
              </View>
            ))}
            {hasMore ? (
              <LedgerLoadNextButton
                pageSize={ANALYSIS_SHEET_PAGE_SIZE}
                onPress={loadMore}
              />
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  totalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    gap: space[4],
  },
  totalLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  totalAmount: {
    color: moneyFlow.income.solid,
  },
  totalMeta: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: space[10],
    paddingTop: space[10],
    paddingBottom: space[6],
  },
  headMeta: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[10],
    paddingVertical: space[10],
  },
  rateRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  rateRowSel: {
    backgroundColor: colors.primarySoft,
  },
  pos: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    width: 18,
  },
  rateMeta: { flex: 1, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  rateName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    flex: 1,
  },
  cnt: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  rateAmount: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: moneyFlow.income.solid,
  },
  rateAmountZero: {
    color: colors.textMuted,
  },
  rateAmountNeg: {
    color: moneyFlow.expense.solid,
  },
  txnList: { gap: space[10] },
  /**
   * Same bleed as AnalysisTransactionSheet / LedgerDaySectionList so the
   * day header's own 12px pad is the screen inset (not a second pad) and
   * cards keep default cardInset.
   */
  txnListBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  txnListHead: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  txnListCount: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
