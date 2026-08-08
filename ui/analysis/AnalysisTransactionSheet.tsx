import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import {
  formatIsoForDisplay,
  formatRelativeDayFromTodayLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { AmountDisplayFormat, LedgerListScope } from '@/domain/money';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmptyState } from '@/ui/components/EmptyState';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';

/**
 * Sheet body: same vertical pad as select sheets; horizontal pad is half of
 * the global Screen inset (6 vs 12) so ledger cards get more width.
 */
const SHEET_BODY_PAD_H = layout.screenHorizontalPadding / 2; // 6
/** Card inner L/R — half of the default ledger row pad (10 → 5). */
const CARD_CONTENT_PAD_H = space[5];

type Props = {
  visible: boolean;
  title: string;
  /**
   * Civil ISO for cash-flow day sheets. When set, the title uses the profile
   * date format + weekday, and a RelativeDayHint (same as new transaction).
   */
  titleDateIso?: string | null;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Profile date format — same labels as detail linked cards. */
  dateDisplayFormat: DateDisplayFormat;
  /** When set, drill cards use account-scope transfer signing. */
  accountFilterId?: string | null;
  /** Full analysis lines — same ledger cards as Global Transactions. */
  transactions: AnalysisLine[];
  onClose: () => void;
  onPressTransaction: (transactionId: string) => void;
};

/**
 * Drill sheet: ledger cards (DRY with Global Transactions), not a custom list.
 * Wider than picker sheets: card edges use Screen 12px inset; body + card
 * side padding are halved so more of each transaction is visible.
 * Dates use {@link formatIsoForDisplay} like transaction-detail linked cards.
 */
export function AnalysisTransactionSheet({
  visible,
  title,
  titleDateIso = null,
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  accountFilterId = null,
  transactions,
  onClose,
  onPressTransaction,
}: Props) {
  const ledgerScope: LedgerListScope =
    accountFilterId != null ? 'account' : 'global';
  const dayIso =
    titleDateIso != null && titleDateIso.length >= 10 ? titleDateIso : null;
  const displayTitle = dayIso
    ? formatIsoForDisplay(dayIso, dateDisplayFormat)
    : title;
  const a11yTitle = dayIso
    ? `${displayTitle} · ${formatRelativeDayFromTodayLabel(dayIso)}`
    : displayTitle;

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onClose}
      motionVariant="sheet"
      edgePaddingHorizontal={layout.screenHorizontalPadding}
      bodyStyle={styles.sheetBody}
    >
      {dayIso ? (
        <View
          style={styles.dayTitleRow}
          accessibilityRole="header"
          accessibilityLabel={a11yTitle}
        >
          <Text style={[selectSheetStyles.sheetTitle, styles.dayTitleText]}>
            {displayTitle}
          </Text>
          <Text style={styles.dayRelativeBullet}> · </Text>
          <Text style={styles.dayRelativeParen}>(</Text>
          <RelativeDayHint iso={dayIso} />
          <Text style={styles.dayRelativeParen}>)</Text>
        </View>
      ) : (
        <Text style={selectSheetStyles.sheetTitle}>{displayTitle}</Text>
      )}
      {subtitle.trim().length > 0 ? (
        <Text style={selectSheetStyles.sheetHint}>{subtitle}</Text>
      ) : null}

      <View style={styles.list}>
        {transactions.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No transactions"
            body="No transactions found for this selection."
          />
        ) : (
          transactions.map((t) => (
            <GlobalTransactionLedgerCard
              key={t.transactionId}
              applyScreenInset={false}
              contentPaddingHorizontal={CARD_CONTENT_PAD_H}
              item={analysisLineToLedgerCard(t, accountFilterId)}
              ledgerScope={ledgerScope}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              dateLabel={formatIsoForDisplay(
                t.transactionDate,
                dateDisplayFormat,
              )}
              onPress={() => {
                onClose();
                onPressTransaction(t.transactionId);
              }}
            />
          ))
        )}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: SHEET_BODY_PAD_H,
  },
  /** Date + (N days ago) on one line — same pattern as FieldLabel date + RelativeDayHint. */
  dayTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    marginBottom: space[12],
  },
  /** Drop sheetTitle bottom margin — spacing is on dayTitleRow. */
  dayTitleText: {
    marginBottom: 0,
  },
  dayRelativeBullet: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
  dayRelativeParen: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
  list: { marginTop: space[8], gap: space[8] },
});
