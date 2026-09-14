/**
 * Cashback report — % summary + date-wise transaction list.
 * Signed cashback under each amount (shared ledger card). Tap a % row to filter.
 */

import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  analysisFormToCashflowDisplayMinor,
  cashbackReportRateKey,
  cashbackReportRatePairKey,
  filterCashbackReport,
  formatCashbackReportRateLabel,
  type CashbackByRateRow,
  type CashbackReport,
  type CashbackReportRateSelection,
} from '@/domain/analysis';
import { type DateDisplayFormat, formatIsoRangeForDisplay } from '@/domain/dates';
import {
  formatMoneyMinor,
  globalListDayTotalsFromSignedRows,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  REWARD_CONVERSION_ENABLED,
  cashbackByRateSubtitle,
  sameCashbackRatePair,
} from '@/features/rewardConversion';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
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
import { analysisReportTitle } from './analysisReports';
import { analysisPanelStyles } from './analysisPanelStyles';
import { analysisSheetCountLabel } from './analysisSheetPaging';
import { CASHBACK_EARN_EMPTY_ICON } from './cashbackPageIcons';

type Props = {
  report: CashbackReport;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  windowStartIso: string;
  windowEndIso: string;
  /** Fallback when ISO span is unavailable (Analysis chrome label). */
  windowRangeLabel?: string;
  accountFilterId?: string | null;
  selectedRates: readonly CashbackReportRateSelection[];
  onSelectedRatesChange: (next: CashbackReportRateSelection[]) => void;
  onPressLine: (transactionId: string) => void;
};

/** Same tap? A nominal `%` never equals an exact pair; pairs compare resolved. */
function sameRateSelection(
  a: CashbackReportRateSelection,
  b: CashbackReportRateSelection,
): boolean {
  if (a === 'none' || b === 'none') return a === b;
  if (typeof a === 'number' || typeof b === 'number') return a === b;
  return sameCashbackRatePair(a, b);
}

function byRateRowId(rate: CashbackByRateRow): string {
  return rate.percentBp == null
    ? 'none'
    : `${rate.percentBp}|${rate.rewardPointValuePaise}`;
}

export function AnalysisCashbackReport({
  report,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  windowStartIso,
  windowEndIso,
  windowRangeLabel,
  accountFilterId = null,
  selectedRates,
  onSelectedRatesChange,
  onPressLine,
}: Props) {
  const visible = useMemo(
    () =>
      filterCashbackReport(report, selectedRates, {
        rewardConversionSort: REWARD_CONVERSION_ENABLED,
      }),
    [report, selectedRates],
  );
  const total = visible.rows.length;
  const countLabel = analysisSheetCountLabel(total, total);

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
        visible.rows.map((row) => ({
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
    [visible.rows, dayTotals, dateDisplayFormat, cashbackByDay],
  );

  const windowRangeDisplay = useMemo(() => {
    const formatted = formatIsoRangeForDisplay(
      windowStartIso,
      windowEndIso,
      dateDisplayFormat,
    );
    if (formatted) return formatted;
    return windowRangeLabel?.trim() ?? '';
  }, [
    windowStartIso,
    windowEndIso,
    dateDisplayFormat,
    windowRangeLabel,
  ]);

  const totalRawMinor = useMemo(
    () => visible.rows.reduce((sum, row) => sum + row.cashbackMinor, 0),
    [visible.rows],
  );
  const totalReversalMinor = totalRawMinor - visible.totalCashbackMinor;
  const totalRawLabel = formatMoneyMinor(
    totalRawMinor,
    currencySymbol,
    amountDisplayFormat,
  ).text;
  const totalReversalLabel = formatMoneyMinor(
    totalReversalMinor,
    currencySymbol,
    amountDisplayFormat,
  ).text;

  function onPressRate(rate: CashbackByRateRow) {
    const key = cashbackReportRatePairKey(
      rate.percentBp,
      rate.rewardPointValuePaise,
    );
    if (soleRate != null && sameRateSelection(soleRate, key)) {
      onSelectedRatesChange([]);
      return;
    }
    onSelectedRatesChange([key]);
  }

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader title={analysisReportTitle('cashback')} />

      <View style={styles.totalCard}>
        <View style={styles.totalHeadRow}>
          <Text style={styles.totalLabel}>
            {totalReversalMinor !== 0
              ? 'Total cashback (net)'
              : 'Total cashback'}
          </Text>
          {windowRangeDisplay ? (
            <View style={styles.periodPill}>
              <Text style={styles.periodPillText} numberOfLines={1}>
                {windowRangeDisplay}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.totalAmountRow}>
          <MoneyText
            minor={visible.totalCashbackMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="lg"
            numberOfLines={1}
            style={styles.totalAmount}
          />
          {visible.txnCount > 0 && totalReversalMinor !== 0 ? (
            <Text style={styles.totalBreakdown} numberOfLines={2}>
              (raw {totalRawLabel} · reversal {totalReversalLabel})
            </Text>
          ) : null}
        </View>
      </View>

      {report.byRate.length > 0 ? (
        <View style={analysisPanelStyles.panel}>
          <View style={styles.panelHead}>
            <Text style={styles.headMeta}>
              By rate
              {visible.byRate.length > 1
                ? ` · ${visible.byRate.length} rates`
                : ''}
            </Text>
          </View>
          {visible.byRate.map((rate, i) => {
            const key = cashbackReportRateKey(rate.percentBp);
            const subtitle = cashbackByRateSubtitle(
              rate.percentBp,
              rate.rewardPointValuePaise,
            );
            const selected =
              soleRate != null &&
              sameRateSelection(
                soleRate,
                cashbackReportRatePairKey(
                  rate.percentBp,
                  rate.rewardPointValuePaise,
                ),
              );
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
                key={byRateRowId(rate)}
                onPress={() => onPressRate(rate)}
                style={[
                  styles.rateRow,
                  i < visible.byRate.length - 1 && styles.rateRowBorder,
                  selected && styles.rateRowSel,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={
                  subtitle
                    ? `${formatCashbackReportRateLabel(key)}, ${subtitle}, ${rate.txnCount} transactions`
                    : `${formatCashbackReportRateLabel(key)}, ${rate.txnCount} transactions`
                }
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
                  {subtitle ? (
                    <Text style={styles.rateSubtitle} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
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
          icon={CASHBACK_EARN_EMPTY_ICON}
          title="No cashback"
          body="No transactions in this window for the account, type, and cashback filter."
        />
      ) : (
        <View style={styles.txnList}>
          <View style={styles.txnListHeadRow}>
            <Text style={analysisPanelStyles.sectionTitle}>Transactions</Text>
            {countLabel ? (
              <Text style={styles.txnListCount} numberOfLines={1}>
                {countLabel}
              </Text>
            ) : null}
          </View>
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
  totalHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  totalLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  totalAmount: {
    color: moneyFlow.income.solid,
  },
  totalAmountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: space[6],
  },
  totalBreakdown: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  periodPill: {
    flexShrink: 0,
    maxWidth: '58%',
    paddingHorizontal: space[8],
    paddingVertical: space[3],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.accentPurple,
    backgroundColor: colors.accentPurpleSoft,
  },
  periodPillText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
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
  rateSubtitle: {
    marginTop: 2,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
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
  txnList: { gap: space[6] },
  /**
   * Same bleed as AnalysisTransactionSheet / LedgerDaySectionList so the
   * day header's own 12px pad is the screen inset (not a second pad) and
   * cards keep default cardInset.
   */
  txnListBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  txnListHeadRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[8],
  },
  txnListCount: {
    flexShrink: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
