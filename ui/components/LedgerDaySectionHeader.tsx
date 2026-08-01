/**
 * Day section header for ledger lists — date pill + bridge rule + Net totals.
 * Canonical chrome shared by account ledger and Global Transactions tab.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';
import {
  colors,
  fonts,
  fontSize,
  layout,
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
   * `typeCounts` = E/I/T counts (Excel import preview).
   */
  totalsDensity?: 'inline' | 'typeCounts';
};

export function LedgerDaySectionHeader({
  title,
  totals,
  currencySymbol,
  amountDisplayFormat,
  totalsDensity = 'inline',
}: LedgerDaySectionHeaderProps) {
  return (
    <View style={styles.dayHeader}>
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
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: space[10],
    paddingVertical: space[4],
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    // Wider so "31-Jul-2026 · Fri" fits without clipping the weekday.
    maxWidth: '62%',
  },
  dayTitle: {
    fontFamily: fonts.semibold,
    fontSize: Math.round(fontSize.xs * 1.15),
    color: colors.textSoft,
    includeFontPadding: false,
  },
  dayHeaderBridge: {
    flex: 1,
    minWidth: space[8],
    justifyContent: 'center',
  },
  dayHeaderRule: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: 'rgba(197, 208, 224, 0.28)',
  },
});
