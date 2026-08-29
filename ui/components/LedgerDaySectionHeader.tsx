/**
 * Day section header for ledger lists — date pill + bridge rule + Net totals.
 * Canonical chrome shared by account ledger and Global Transactions tab.
 *
 * Date pill, bridge, and Net wrap MUST stay siblings on this row.
 * `LedgerPeriodTotalsRow` inline `maxWidth: 55%` is vs this full row —
 * wrapping Net in a nested column shrinks/clips the pill on every list.
 * Cashback-report day CB is a second line under this row (right-aligned,
 * same pad as Net). Do not put it inside the Net wrap — that widens/shifts
 * the pill and vertically un-centers the date pill.
 */

import { Platform, StyleSheet, Text, View } from 'react-native';

import {
  formatSignedCashback,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

type LedgerDaySectionHeaderProps = {
  title: string;
  totals: LedgerPeriodTotals;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /**
   * `inline` = Net money (ledger / Global list).
   * `typeCounts` = Exp/Inv/Inc/Trf counts (Excel import preview + catch-up).
   */
  totalsDensity?: 'inline' | 'typeCounts';
  /** Cashback report: that day's signed cashback, right-aligned under Net. */
  cashbackMinor?: number;
};

export function LedgerDaySectionHeader({
  title,
  totals,
  currencySymbol,
  amountDisplayFormat,
  totalsDensity = 'inline',
  cashbackMinor,
}: LedgerDaySectionHeaderProps) {
  const netCaption =
    cashbackMinor == null
      ? null
      : cashbackMinor === 0
        ? { text: 'CB —', color: colors.textMuted }
        : {
            text: `CB ${formatSignedCashback(cashbackMinor, currencySymbol, amountDisplayFormat).text}`,
            color:
              cashbackMinor > 0
                ? moneyFlow.income.solid
                : moneyFlow.expense.solid,
          };
  return (
    <View>
      <View
        style={[
          styles.dayHeader,
          netCaption ? styles.dayHeaderWithCaption : null,
        ]}
      >
        <View style={styles.dayPill}>
          <Text style={styles.dayTitle} numberOfLines={1}>
            {title}
          </Text>
        </View>
        <View
          style={styles.dayHeaderBridge}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.dayHeaderRule} />
        </View>
        <LedgerPeriodTotalsRow
          totals={totals}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          density={totalsDensity}
        />
      </View>
      {netCaption ? (
        <Text
          style={[styles.dayCashback, { color: netCaption.color }]}
          numberOfLines={1}
        >
          {netCaption.text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dayHeader: {
    backgroundColor: colors.background,
    paddingTop: space[10],
    paddingBottom: space[8],
    paddingHorizontal: layout.screenHorizontalPadding,
    flexDirection: 'row',
    alignItems: 'center',
    // No gap — bridge rule must touch date pill and net pill edges.
    gap: 0,
  },
  dayPill: {
    flexShrink: 1,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    borderWidth: 1,
    borderColor: colors.primaryGlow,
    // Wider so "31-Jul-2026 · Fri" fits without clipping the weekday.
    maxWidth: '62%',
    // Soft blue glow — stronger on iOS (colored shadow); Android uses rim + elevation.
    ...Platform.select({
      ios: {
        shadowColor: colors.primaryInk,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.55,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
        // Colored halo substitute — elevation alone is neutral grey.
        borderColor: colors.primaryA55,
        backgroundColor: colors.primaryA22,
      },
      default: {
        shadowColor: colors.primaryInk,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
    }),
  },
  dayTitle: {
    fontFamily: fonts.semibold,
    fontSize: Math.round(fontSize.xs * 1.15) + 2,
    color: colors.textPrimary,
    includeFontPadding: false,
  },
  dayHeaderBridge: {
    flex: 1,
    minWidth: space[8],
    justifyContent: 'center',
  },
  dayHeaderRule: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.dividerSoft,
  },
  /** Tuck Net closer to the CB line so the row stays date | line | Net. */
  dayHeaderWithCaption: {
    paddingBottom: space[2],
  },
  dayCashback: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[8],
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    marginTop: 1,
  },
});
