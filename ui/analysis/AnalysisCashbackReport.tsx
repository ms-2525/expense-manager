/**
 * Cashback report — total earn, % rollups, ranked txns.
 * Amounts from domain cashbackAmountMinor (rate on txn, not a stored ₹).
 * Rate totals key by % only (account-wise masters with the same % merge).
 */

import { StyleSheet, Text, View } from 'react-native';

import type { CashbackReport } from '@/domain/analysis';
import {
  formatMoneyMinor,
  formatPercentLabel,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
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

import { AnalysisLedgerLineList } from './AnalysisLedgerLineList';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';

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
  const lines = report.rows.map((r) => r.line);
  const totalText = formatMoneyMinor(
    report.totalCashbackMinor,
    currencySymbol,
    amountDisplayFormat,
  ).text;
  const maxRateEarn = Math.max(
    1,
    ...report.byRate.map((r) => r.cashbackMinor),
  );
  const barColor = moneyFlow.income.solid;

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Cashback"
        subtitle={`${windowRangeLabel} · rates on spends · largest earn first`}
      />

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total cashback</Text>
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
            : `${report.txnCount} txn${report.txnCount !== 1 ? 's' : ''} · ${totalText} earn`}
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
                style={[analysisPanelStyles.swatch, { backgroundColor: barColor }]}
              />
              <Text style={analysisPanelStyles.legendLabel}>Earn</Text>
            </View>
          </View>
          {report.byRate.map((rate, i) => {
            const barPct = Math.min(
              100,
              (rate.cashbackMinor / maxRateEarn) * 100,
            );
            const sharePct =
              report.totalCashbackMinor > 0
                ? Math.round(
                    (rate.cashbackMinor / report.totalCashbackMinor) * 100,
                  )
                : 0;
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
                        { width: `${barPct}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                </View>
                <MoneyText
                  minor={rate.cashbackMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  size="sm"
                  numberOfLines={1}
                  style={styles.rateAmount}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      <AnalysisLedgerLineList
        lines={lines}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        dateDisplayFormat={dateDisplayFormat}
        empty={{
          icon: 'gift-outline',
          title: 'No cashback',
          body: 'No transactions with a cashback rate in this window. Set a rate on spends, or change the period / account.',
        }}
        onPressLine={(line) => onPressLine(line.transactionId)}
      />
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
    paddingVertical: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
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
    gap: space[10],
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
  rateRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  pos: {
    width: 22,
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  rateMeta: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[6],
  },
  rateName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  share: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  barTrack: {
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.stroke,
    overflow: 'hidden',
    marginTop: space[4],
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
    minWidth: 2,
  },
  rateAmount: {
    color: moneyFlow.income.solid,
    fontFamily: fonts.semibold,
    maxWidth: 96,
  },
});
