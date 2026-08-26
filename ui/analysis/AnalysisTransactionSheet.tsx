import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import {
  formatIsoForDisplay,
  formatRelativeDayFromTodayLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { AmountDisplayFormat, LedgerListScope } from '@/domain/money';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmptyState } from '@/ui/components/EmptyState';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';
import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetCountLabel,
  analysisSheetHasMore,
  analysisSheetNextLimit,
  analysisSheetVisibleLimit,
} from './analysisSheetPaging';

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
  /** Full sorted analysis lines — this sheet pages them. Do not pre-slice. */
  transactions: AnalysisLine[];
  onClose: () => void;
  /**
   * Show this sheet again after Back from a tapped transaction.
   * Parent must pass rebuilt `transactions` for the same tap (not a snapshot).
   */
  onReopen: () => void;
  onPressTransaction: (transactionId: string) => void;
  /**
   * Sticky actions under the list (Budget **Edit budget**).
   * Analysis hosts omit this. Ignored when `hosted`.
   */
  footer?: ReactNode;
  /**
   * Render the list inside an already-open overlay (landscape calendar Modal).
   * Do not wrap in CenteredOverlay — that would nest Modals.
   */
  hosted?: boolean;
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
  onReopen,
  onPressTransaction,
  footer,
  hosted = false,
}: Props) {
  // Same close → push → Back reopen as picker Manage gears (do not leave
  // this Modal up while the transaction stack screen mounts).
  const { pressSheetGear } = useReopenSheetAfterManageGear(onReopen, onClose);
  const [visibleLimit, setVisibleLimit] = useState(ANALYSIS_SHEET_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(ANALYSIS_SHEET_PAGE_SIZE);
  }, [transactions]);

  const total = transactions.length;
  const limit = analysisSheetVisibleLimit(total, visibleLimit);
  const pageRows = transactions.slice(0, limit);
  const hasMore = analysisSheetHasMore(limit, total);
  const countLabel = analysisSheetCountLabel(limit, total);

  const loadMore = useCallback(() => {
    setVisibleLimit((current) => analysisSheetNextLimit(current, total));
  }, [total]);

  const handlePressTransaction = useCallback(
    (transactionId: string) => {
      // Hosted list unmounts when the sheet closes — parent owns the
      // reopen gate so navigate is not cancelled.
      if (hosted) {
        onPressTransaction(transactionId);
        return;
      }
      pressSheetGear(() => onPressTransaction(transactionId));
    },
    [hosted, pressSheetGear, onPressTransaction],
  );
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

  const body = (
    <>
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
        <Text
          style={[
            selectSheetStyles.sheetHint,
            countLabel ? styles.subtitleAboveCount : null,
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {countLabel ? (
        <Text style={selectSheetStyles.sheetHint}>{countLabel}</Text>
      ) : null}

      <View style={styles.list}>
        {total === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No transactions"
            body="No transactions found for this selection."
          />
        ) : (
          pageRows.map((t) => (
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
              onPress={() => handlePressTransaction(t.transactionId)}
            />
          ))
        )}
      </View>
      {hasMore ? (
        <LedgerLoadNextButton
          bleedHorizontal={false}
          pageSize={ANALYSIS_SHEET_PAGE_SIZE}
          onPress={loadMore}
        />
      ) : null}
    </>
  );

  if (hosted) {
    if (!visible) return null;
    return (
      <View style={styles.hostedRoot}>
        <View style={styles.hostedHead}>
          <View style={styles.hostedHeadSpacer} />
          <HeaderIconButton
            icon="close"
            accessibilityLabel="Close transaction list"
            onPress={onClose}
          />
        </View>
        <ScrollView
          style={styles.hostedScroll}
          contentContainerStyle={styles.sheetBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
        >
          {body}
        </ScrollView>
      </View>
    );
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onClose}
      motionVariant="sheet"
      edgePaddingHorizontal={layout.screenHorizontalPadding}
      bodyStyle={styles.sheetBody}
      footer={footer}
    >
      {body}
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
  /** Keep the count line tight under the period / scope hint. */
  subtitleAboveCount: {
    marginBottom: space[2],
  },
  hostedRoot: {
    flex: 1,
    minHeight: 0,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  hostedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space[8],
    paddingTop: space[8],
  },
  hostedHeadSpacer: {
    flex: 1,
  },
  hostedScroll: {
    flex: 1,
    minHeight: 0,
  },
});
