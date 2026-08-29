/**
 * Cashback report — total net earn, % rollups, ranked txns with earn ₹.
 * Amounts from domain cashbackAmountMinor (rate on txn, not a stored ₹).
 * Rate totals key by % only (account-wise masters with the same % merge).
 */

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CashbackReport } from '@/domain/analysis';
import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  formatPercentLabel,
  type AmountDisplayFormat,
} from '@/domain/money';
import { EmptyState } from '@/ui/components/EmptyState';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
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
  onPressLine: (transactionId: string) => void;
};

export function AnalysisCashbackReport({
  report,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  windowRangeLabel,
  onPressLine,
}: Props) {
  const [visibleLimit, setVisibleLimit] = useState(ANALYSIS_SHEET_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(ANALYSIS_SHEET_PAGE_SIZE);
  }, [report.rows]);

  const total = report.rows.length;
  const limit = analysisSheetVisibleLimit(total, visibleLimit);
  const pageRows = report.rows.slice(0, limit);
  const hasMore = analysisSheetHasMore(limit, total);
  const countLabel = analysisSheetCountLabel(limit, total);

  const loadMore = useCallback(() => {
    setVisibleLimit((current) => analysisSheetNextLimit(current, total));
  }, [total]);

  const totalText = formatMoneyMinor(
    report.totalCashbackMinor,
    currencySymbol,
    amountDisplayFormat,
  ).text;
  const maxRateMag = Math.max(
    1,
    ...report.byRate.map((r) => Math.abs(r.cashbackMinor)),
  );
  const rateShareDenom =
    report.byRate.reduce((s, r) => s + Math.abs(r.cashbackMinor), 0) || 1;
  const barColor = moneyFlow.income.solid;

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Cashback"
        subtitle={`${windowRangeLabel} · net earn on rates · largest |earn| first`}
      />

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total cashback (net)</Text>
        <MoneyText
          minor={report.totalCashbackMinor}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          size="lg"
          numberOfLines={1}
          style={styles.totalAmount}
        />
        <Text style={styles.totalMeta} numberOfLines={1}>
          {report.txnCount === 0
            ? 'No cashback in this window'
            : `${report.txnCount} txn${report.txnCount !== 1 ? 's' : ''} · ${totalText} net`}
        </Text>
      </View>

      {report.byRate.length > 0 ? (
        <View style={analysisPanelStyles.panel}>
          <View style={styles.panelHead}>
            <Text style={styles.headMeta}>
              By rate · same % totals as one
              {report.byRate.length > 1
                ? ` · ${report.byRate.length} rates`
                : ''}
            </Text>
            <View style={analysisPanelStyles.legendItem}>
              <View
                style={[
                  analysisPanelStyles.swatch,
                  { backgroundColor: barColor },
                ]}
              />
              <Text style={analysisPanelStyles.legendLabel}>Earn</Text>
            </View>
          </View>
          {report.byRate.map((rate, i) => {
            const barPct = Math.min(
              100,
              (Math.abs(rate.cashbackMinor) / maxRateMag) * 100,
            );
            const sharePct = Math.round(
              (Math.abs(rate.cashbackMinor) / rateShareDenom) * 100,
            );
            return (
              <View
                key={rate.percentBp}
                style={[
                  styles.rateRow,
                  i < report.byRate.length - 1 && styles.rateRowBorder,
                ]}
              >
                <Text style={styles.pos}>{i + 1}</Text>
                <View style={styles.rateMeta}>
                  <View style={styles.nameRow}>
                    <Text style={styles.rateName} numberOfLines={1}>
                      {formatPercentLabel(rate.percentBp)}
                    </Text>
                    <Text style={styles.share}>{sharePct}%</Text>
                  </View>
                  <Subtext numberOfLines={1}>
                    {rate.txnCount} txn{rate.txnCount !== 1 ? 's' : ''}
                  </Subtext>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${barPct}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                </View>
                <MoneyText
                  minor={rate.cashbackMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="md"
                  numberOfLines={1}
                  style={styles.rateAmount}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      {report.rows.length === 0 ? (
        <EmptyState
          icon="gift-outline"
          title="No cashback"
          body="No transactions with a cashback rate in this window. Set a rate on spends, or change the period / account."
        />
      ) : (
        <View style={styles.txnList}>
          <Text style={styles.txnListHead}>
            Transactions · earn shown first
          </Text>
          {countLabel ? (
            <Text style={styles.txnListCount}>{countLabel}</Text>
          ) : null}
          {pageRows.map((row) => (
            <View key={row.line.transactionId} style={styles.txnBlock}>
              <View style={styles.earnRow}>
                <Text style={styles.earnLabel}>Earn</Text>
                <MoneyText
                  minor={row.cashbackMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="md"
                  numberOfLines={1}
                  style={styles.earnAmt}
                />
                <Text style={styles.earnPct}>
                  {formatPercentLabel(row.percentBp)}
                </Text>
              </View>
              <GlobalTransactionLedgerCard
                applyScreenInset={false}
                item={analysisLineToLedgerCard(row.line)}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                dateLabel={formatIsoForDisplay(
                  row.line.transactionDate,
                  dateDisplayFormat,
                )}
                onPress={() => onPressLine(row.line.transactionId)}
              />
            </View>
          ))}
          {hasMore ? (
            <LedgerLoadNextButton
              bleedHorizontal={false}
              pageSize={ANALYSIS_SHEET_PAGE_SIZE}
              onPress={loadMore}
            />
          ) : null}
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
  pos: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    width: 18,
  },
  rateMeta: { flex: 1, minWidth: 0, gap: space[4] },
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
  share: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  barTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.stroke,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  rateAmount: {
    color: moneyFlow.income.solid,
  },
  txnList: { gap: space[10] },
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
  txnBlock: { gap: space[4] },
  earnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingHorizontal: space[4],
  },
  earnLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  earnAmt: {
    color: moneyFlow.income.solid,
  },
  earnPct: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
});
