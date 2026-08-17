/**
 * Day section header for ledger lists — date pill + bridge rule + Net totals.
 * Canonical chrome shared by account ledger and Global Transactions tab.
 */

import { Platform, StyleSheet, Text, View } from 'react-native';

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
   * `typeCounts` = Exp/Inv/Inc/Trf counts (Excel import preview + catch-up).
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
        shadowColor: colors.primaryBright,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.55,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
        // Colored halo substitute — elevation alone is neutral grey.
        borderColor: 'rgba(28, 108, 255, 0.55)',
        backgroundColor: 'rgba(28, 108, 255, 0.22)',
      },
      default: {
        shadowColor: colors.primaryBright,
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
    backgroundColor: 'rgba(197, 208, 224, 0.28)',
  },
});
